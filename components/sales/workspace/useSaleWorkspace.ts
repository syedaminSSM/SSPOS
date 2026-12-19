"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CompletedSale,
  Product,
  SaleDraft,
  SalePriceTier,
} from "@/app/sale/types";
import { isCompletedSale } from "@/components/sales/SalesHistory";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";
import { getSaleTotals, useSaleStore } from "@/store/sale-store";
import { useUserStore } from "@/store/user-store";

type ActionState = "idle" | "saving-draft" | "completing";
type TierPromptAction = "save" | "save-new" | "complete";

type CatalogResponse = {
  categories: { id: string; name: string; iconPath: string | null }[];
  products: Product[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCatalogProduct(value: unknown): value is Product {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.brand === "string" &&
    typeof value.category === "string" &&
    typeof value.image === "string" &&
    typeof value.unit === "string" &&
    typeof value.bulkPackSize === "number" &&
    typeof value.retailPrice === "number" &&
    typeof value.wholesalePrice === "number" &&
    typeof value.deliveryWholesalePrice === "number" &&
    typeof value.mrp === "number"
  );
}

function isCatalogResponse(value: unknown): value is CatalogResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.categories) &&
    value.categories.every(
      (category) =>
        isRecord(category) &&
        typeof category.id === "string" &&
        typeof category.name === "string" &&
        (typeof category.iconPath === "string" || category.iconPath === null),
    ) &&
    Array.isArray(value.products) &&
    value.products.every(isCatalogProduct)
  );
}

export function useSaleWorkspace(userId: string) {
  const queryClient = useQueryClient();
  const currentUser = useUserStore((state) => state.user);
  const saleOwner = useSaleStore((state) => state.ownerId);
  const items = useSaleStore((state) => state.items);
  const priceTier = useSaleStore((state) => state.priceTier);
  const customer = useSaleStore((state) => state.customer);
  const activeDraftId = useSaleStore((state) => state.activeDraftId);
  const paymentMethod = useSaleStore((state) => state.paymentMethod);
  const amountPaid = useSaleStore((state) => state.amountPaid);

  const addProduct = useSaleStore((state) => state.addProduct);
  const changeQuantity = useSaleStore((state) => state.changeQuantity);
  const changePrice = useSaleStore((state) => state.changePrice);
  const changeOrderUnit = useSaleStore((state) => state.changeOrderUnit);
  const setDeliveryStatus = useSaleStore((state) => state.setDeliveryStatus);
  const changePriceTier = useSaleStore((state) => state.changePriceTier);
  const replaceItems = useSaleStore((state) => state.replaceItems);
  const setCustomer = useSaleStore((state) => state.setCustomer);
  const setPaymentMethod = useSaleStore((state) => state.setPaymentMethod);
  const setAmountPaid = useSaleStore((state) => state.setAmountPaid);
  const setActiveDraftId = useSaleStore((state) => state.setActiveDraftId);
  const setOwner = useSaleStore((state) => state.setOwner);
  const clearSale = useSaleStore((state) => state.clear);
  const removeProduct = useSaleStore((state) => state.removeProduct);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [invoiceSale, setInvoiceSale] = useState<CompletedSale | null>(null);
  const [actionState, setActionState] = useState<ActionState>("idle");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [tierPromptAction, setTierPromptAction] =
    useState<TierPromptAction | null>(null);
  const [includePreviousCredit, setIncludePreviousCredit] = useState(false);
  const [previousCreditBalance, setPreviousCreditBalance] = useState(0);

  const cart = useMemo(
    () => ({
      items,
      priceTier,
      ...getSaleTotals(items),
      addProduct,
      removeProduct,
      changeQuantity,
      changePrice,
      changeOrderUnit,
      setDeliveryStatus,
      changePriceTier,
      replaceItems,
      clear: clearSale,
    }),
    [
      items,
      priceTier,
      addProduct,
      removeProduct,
      changeQuantity,
      changePrice,
      changeOrderUnit,
      setDeliveryStatus,
      changePriceTier,
      replaceItems,
      clearSale,
    ],
  );

  const saveDraftMutation = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const payload = await requestJson("/api/sales/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (
        typeof payload !== "object" ||
        payload === null ||
        !("id" in payload) ||
        typeof payload.id !== "string"
      ) {
        throw new Error("The server returned an invalid draft response.");
      }
      return payload.id;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: saleQueryKeys.drafts }),
  });

  const completeSaleMutation = useMutation({
    mutationFn: async ({
      body,
      draftId,
    }: {
      body: Record<string, unknown>;
      draftId: string | null;
    }) => {
      const payload = await requestJson(
        draftId ? `/api/sales/${draftId}` : "/api/sales",
        {
          method: draftId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );

      if (!isCompletedSale(payload)) {
        throw new Error("The server returned an invalid sale response.");
      }
      return payload;
    },
    onSuccess: async (sale) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: saleQueryKeys.drafts }),
        queryClient.invalidateQueries({ queryKey: ["sales", "history"] }),
        queryClient.invalidateQueries({
          queryKey: saleQueryKeys.customerCredits,
        }),
        ...(sale.customer
          ? [
              queryClient.invalidateQueries({
                queryKey: saleQueryKeys.customerCredit(sale.customer.id),
              }),
            ]
          : []),
      ]);
    },
  });

  useEffect(() => setOwner(userId), [setOwner, userId]);

  const catalogQuery = useQuery({
    queryKey: saleQueryKeys.catalog,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const payload = await requestJson("/api/catalog", { signal });
      if (!isCatalogResponse(payload)) {
        throw new Error("The server returned invalid catalog data.");
      }
      return payload;
    },
  });
  const products = useMemo(
    () => catalogQuery.data?.products ?? [],
    [catalogQuery.data?.products],
  );
  const categories = useMemo(
    () => [
      "All",
      ...(catalogQuery.data?.categories?.map((category) => category.name) ??
        []),
    ],
    [catalogQuery.data?.categories],
  );
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const inCategory =
        selectedCategory === "All" || product.category === selectedCategory;
      const searchText = [
        product.name,
        product.hindiName,
        product.brand,
        product.category,
        product.subCategory,
        product.packType,
        product.bulkPackType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();

      return inCategory && (!query || searchText.includes(query));
    });
  }, [products, search, selectedCategory]);

  const totalDue =
    cart.total + (includePreviousCredit ? previousCreditBalance : 0);
  const paidNow = Math.min(
    amountPaid ?? (paymentMethod === "credit" ? 0 : totalDue),
    totalDue,
  );

  function changeCustomer(nextCustomer: typeof customer) {
    setCustomer(nextCustomer);
    setIncludePreviousCredit(false);
    setPreviousCreditBalance(0);
    if (amountPaid !== null) {
      setAmountPaid(Math.min(amountPaid, cart.total));
    }
  }

  function changePreviousCreditInclusion(balance: number | null) {
    if (balance === null) {
      setIncludePreviousCredit(false);
      setPreviousCreditBalance(0);
      if (amountPaid !== null) {
        setAmountPaid(Math.min(amountPaid, cart.total));
      }
      return;
    }

    setPreviousCreditBalance(balance);
    setIncludePreviousCredit(true);
    if (paymentMethod === "credit") {
      setPaymentMethod("cash");
    }
    setAmountPaid(cart.total + balance);
  }

  async function saveDraft(
    asNew = false,
    tierOverride?: SalePriceTier,
  ): Promise<boolean> {
    if (cart.items.length === 0 || actionState !== "idle") return false;

    setActionState("saving-draft");
    setActionError("");
    setActionNotice("");
    try {
      const savedId = await saveDraftMutation.mutateAsync({
        id: asNew ? null : activeDraftId,
        customerId: customer?.id ?? null,
        items: cart.items,
        paymentMethod,
        pricingTier: tierOverride ?? cart.priceTier,
        amountPaid: Math.min(paidNow, cart.total),
      });
      setActiveDraftId(savedId);
      setActionNotice(
        asNew
          ? "New draft saved. It remains separate from your other drafts."
          : "Draft saved. You can reopen it from Saved drafts.",
      );
      return true;
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to save draft.",
      );
      return false;
    } finally {
      setActionState("idle");
    }
  }

  // A tier is still required when every line uses a custom price.
  function needsTierChoice() {
    return (
      cart.items.length > 0 &&
      cart.items.every((item) => item.type === "custom")
    );
  }

  function requestSaveDraft(asNew = false) {
    if (needsTierChoice()) {
      setTierPromptAction(asNew ? "save-new" : "save");
      return;
    }
    void saveDraft(asNew);
  }

  async function completeSale(tierOverride?: SalePriceTier) {
    if (cart.items.length === 0 || actionState !== "idle") return;

    setActionState("completing");
    setActionError("");
    setActionNotice("");
    try {
      const sale = await completeSaleMutation.mutateAsync({
        draftId: activeDraftId,
        body: {
          customerId: customer?.id ?? null,
          items: cart.items,
          paymentMethod,
          pricingTier: tierOverride ?? cart.priceTier,
          amountPaid: paidNow,
          includePreviousCredit,
        },
      });
      setInvoiceSale(sale);
      cart.clear();
      changeCustomer(null);
      setActiveDraftId(null);
      setPaymentMethod("cash");
      setAmountPaid(null);
      setCartOpen(false);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to complete sale.",
      );
    } finally {
      setActionState("idle");
    }
  }

  function requestCompleteSale() {
    if (needsTierChoice()) {
      setTierPromptAction("complete");
      return;
    }
    void completeSale();
  }

  function showCartOnMobile() {
    setCartOpen(window.matchMedia("(max-width: 767px)").matches);
  }

  async function startNewSale() {
    if (actionState !== "idle") return;

    if (activeDraftId && cart.items.length > 0) {
      if (!(await saveDraft())) return;
    } else if (
      !activeDraftId &&
      cart.items.length > 0 &&
      !window.confirm(
        "Start a new sale and clear the current cart? Save it as a draft first if you need to continue it later.",
      )
    ) {
      return;
    }

    cart.clear();
    changeCustomer(null);
    setActiveDraftId(null);
    setPaymentMethod("cash");
    setAmountPaid(null);
    setActionError("");
    setActionNotice("");
    setTierPromptAction(null);
    setIncludePreviousCredit(false);
    setPreviousCreditBalance(0);
    showCartOnMobile();
  }

  function loadDraft(draft: SaleDraft) {
    if (draft.id !== activeDraftId && cart.items.length > 0) {
      const shouldSwitch = window.confirm(
        "Switch to this saved draft? Unsaved changes in the current sale will be discarded. Save it as a new draft first to keep it.",
      );
      if (!shouldSwitch) return;
    }

    cart.replaceItems(draft.items, draft.pricingTier);
    changeCustomer(draft.customer);
    setActiveDraftId(draft.id);
    setPaymentMethod(draft.paymentMethod);
    setAmountPaid(draft.amountPaid);
    setActionError("");
    setActionNotice("");
    showCartOnMobile();
  }

  function chooseTier(tier: SalePriceTier) {
    const action = tierPromptAction;
    if (!action) return;

    cart.changePriceTier(tier);
    setTierPromptAction(null);
    if (action === "save") void saveDraft(false, tier);
    else if (action === "save-new") void saveDraft(true, tier);
    else void completeSale(tier);
  }

  return {
    currentUser,
    saleOwner,
    cart,
    categories,
    productCount: products.length,
    catalogLoading: catalogQuery.isPending,
    catalogError: catalogQuery.error?.message ?? "",
    filteredProducts,
    search,
    setSearch,
    selectedCategory,
    setSelectedCategory,
    cartOpen,
    setCartOpen,
    customer,
    setCustomer: changeCustomer,
    includePreviousCredit,
    previousCreditBalance,
    totalDue,
    changePreviousCreditInclusion,
    activeDraftId,
    paymentMethod,
    setPaymentMethod,
    paidNow,
    setAmountPaid,
    actionState,
    actionError,
    actionNotice,
    requestSaveDraft,
    requestCompleteSale,
    startNewSale,
    loadDraft,
    invoiceSale,
    setInvoiceSale,
    tierPromptAction,
    setTierPromptAction,
    chooseTier,
  };
}
