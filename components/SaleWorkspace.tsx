"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bookmark, PackageCheck, X } from "lucide-react";
import { products } from "@/app/sale/data";
import type { CompletedSale, SalePriceTier, SaleDraft } from "@/app/sale/types";
import SaleHeader from "@/components/SaleHeader";
import ProductSearch from "@/components/ProductSearch";
import ProductGrid from "@/components/ProductGrid";
import FloatingCartButton from "@/components/FloatingCartButton";
import CartModal from "@/components/CartModal";
import InvoiceModal from "@/components/sales/InvoiceModal";
import { isCompletedSale } from "@/components/sales/SalesHistory";
import { getSaleTotals, useSaleStore } from "@/store/sale-store";
import { saleQueryKeys } from "@/lib/sale-query-keys";
import { useUserStore } from "@/store/user-store";

type SaleWorkspaceProps = {
  userId: string;
  userName: string;
};

type ActionState = "idle" | "saving-draft" | "completing";

function getApiError(payload: unknown, fallback: string) {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return fallback;
}

export default function SaleWorkspace({
  userId,
  userName,
}: SaleWorkspaceProps) {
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
  const changePriceTier = useSaleStore((state) => state.changePriceTier);
  const replaceItems = useSaleStore((state) => state.replaceItems);
  const setCustomer = useSaleStore((state) => state.setCustomer);
  const setPaymentMethod = useSaleStore((state) => state.setPaymentMethod);
  const setAmountPaid = useSaleStore((state) => state.setAmountPaid);
  const setActiveDraftId = useSaleStore((state) => state.setActiveDraftId);
  const setOwner = useSaleStore((state) => state.setOwner);
  const clearSale = useSaleStore((state) => state.clear);
  const removeProduct = useSaleStore((state) => state.removeProduct);
  const totals = useMemo(() => getSaleTotals(items), [items]);
  const cart = {
    items,
    priceTier,
    ...totals,
    addProduct,
    removeProduct,
    changeQuantity,
    changePrice,
    changeOrderUnit,
    changePriceTier,
    replaceItems,
    clear: clearSale,
  };
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [invoiceSale, setInvoiceSale] = useState<CompletedSale | null>(null);
  const [actionState, setActionState] = useState<ActionState>("idle");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [tierPromptAction, setTierPromptAction] = useState<
    "save" | "save-new" | "complete" | null
  >(null);
  const saveDraftMutation = useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const response = await fetch("/api/sales/drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(getApiError(payload, "Unable to save draft."));
      }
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
      const response = await fetch(
        draftId ? `/api/sales/${draftId}` : "/api/sales",
        {
          method: draftId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(getApiError(payload, "Unable to complete sale."));
      }
      if (!isCompletedSale(payload)) {
        throw new Error("The server returned an invalid sale response.");
      }
      return payload;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: saleQueryKeys.drafts }),
        queryClient.invalidateQueries({ queryKey: ["sales", "history"] }),
      ]);
    },
  });

  useEffect(() => setOwner(userId), [setOwner, userId]);

  const categories = useMemo(
    () => ["All", ...new Set(products.map((product) => product.category))],
    [],
  );
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;
      const searchable = [
        product.name,
        product.hindiName,
        product.brand,
        product.category,
        product.packType,
        product.bulkPackType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase();
      return matchesCategory && (!query || searchable.includes(query));
    });
  }, [search, selectedCategory]);
  const paidNow = Math.min(
    amountPaid ?? (paymentMethod === "credit" ? 0 : cart.total),
    cart.total,
  );
  const showCartOnMobile = () => {
    setCartOpen(window.matchMedia("(max-width: 767px)").matches);
  };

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
        amountPaid: paidNow,
      });
      setActiveDraftId(savedId);
      setActionNotice(
        asNew
          ? "New draft saved. It remains separate from your other drafts."
          : "Draft saved. You can reopen it from Saved drafts.",
      );
      return true;
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : "Unable to save draft.",
      );
      return false;
    } finally {
      setActionState("idle");
    }
  }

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
      const payload = await completeSaleMutation.mutateAsync({
        draftId: activeDraftId,
        body: {
          customerId: customer?.id ?? null,
          items: cart.items,
          paymentMethod,
          pricingTier: tierOverride ?? cart.priceTier,
          amountPaid: paidNow,
        },
      });

      setInvoiceSale(payload);
      cart.clear();
      setCustomer(null);
      setActiveDraftId(null);
      setPaymentMethod("cash");
      setAmountPaid(null);
      setCartOpen(false);
    } catch (caught) {
      setActionError(
        caught instanceof Error ? caught.message : "Unable to complete sale.",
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

  async function startNewSale() {
    if (actionState !== "idle") return;
    if (activeDraftId && cart.items.length > 0) {
      const saved = await saveDraft();
      if (!saved) return;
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
    setCustomer(null);
    setActiveDraftId(null);
    setPaymentMethod("cash");
    setAmountPaid(null);
    setActionError("");
    setActionNotice("");
    setTierPromptAction(null);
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
    setCustomer(draft.customer);
    setActiveDraftId(draft.id);
    setPaymentMethod(draft.paymentMethod);
    setAmountPaid(draft.amountPaid);
    setActionError("");
    setActionNotice("");
    showCartOnMobile();
  }

  if (saleOwner !== userId) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 text-center text-sm text-slate-400 sm:px-6 lg:px-8">
        Loading your sale…
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-7xl flex-col overflow-visible px-3 pb-3 sm:px-6 lg:px-8 md:h-full md:min-h-0 md:overflow-hidden md:pb-2">
      <div className="shrink-0 pt-1">
        <SaleHeader userName={currentUser?.name ?? userName} />
      </div>

      <div className="flex flex-col gap-5 overflow-visible md:grid md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)] md:overflow-hidden xl:gap-6">
        <div className="min-w-0 md:flex md:min-h-0 md:flex-col md:overflow-hidden">
          <section
            aria-label="Find products"
            className="mb-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-2.5 sm:mb-5 sm:p-4 md:shrink-0"
          >
            <ProductSearch
              categories={categories}
              onCategoryChange={setSelectedCategory}
              onSearchChange={setSearch}
              onPriceTierChange={(tier: SalePriceTier) =>
                cart.changePriceTier(tier)
              }
              search={search}
              priceTier={cart.priceTier}
              selectedCategory={selectedCategory}
            />
          </section>

          <section
            aria-labelledby="products-heading"
            className="md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-hidden"
          >
            <div className="mb-2 flex items-center justify-between gap-3 md:mb-3 md:shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <PackageCheck
                    aria-hidden="true"
                    className="text-blue-300"
                    size={18}
                  />
                  <h2
                    className="text-base font-semibold text-white"
                    id="products-heading"
                  >
                    Products
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {filteredProducts.length} of {products.length} products
                  {cart.itemCount > 0 &&
                    ` · ${cart.itemCount} units in current sale`}
                </p>
              </div>
              <button
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white md:hidden"
                onClick={() => setCartOpen(true)}
                type="button"
              >
                <Bookmark aria-hidden="true" size={15} />
                <span>Saved drafts / cart</span>
              </button>
            </div>

            <div className="pb-2 md:panel-scroll md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:pb-3">
              <ProductGrid
                onAdd={cart.addProduct}
                onDecrease={(product) =>
                  cart.changeQuantity(
                    product.id,
                    (cart.quantities[product.id] ?? 0) - 1,
                  )
                }
                onIncrease={(product) =>
                  cart.changeQuantity(
                    product.id,
                    (cart.quantities[product.id] ?? 0) + 1,
                  )
                }
                products={filteredProducts}
                quantities={cart.quantities}
                priceTier={cart.priceTier}
              />
            </div>
          </section>
        </div>

        <div className="contents md:relative md:block md:h-full md:min-h-0 md:min-w-0 md:overflow-hidden">
          <CartModal
            actionError={actionError}
            actionNotice={actionNotice}
            actionState={actionState}
            amountPaid={paidNow}
            activeDraftId={activeDraftId}
            customer={customer}
            items={cart.items}
            priceTier={cart.priceTier}
            onClear={() => {
              cart.clear();
              setAmountPaid(null);
            }}
            onClose={() => setCartOpen(false)}
            onCompleteSale={requestCompleteSale}
            onCustomerChange={setCustomer}
            onLoadDraft={loadDraft}
            onNewSale={startNewSale}
            onOrderUnitChange={cart.changeOrderUnit}
            onPaymentMethodChange={setPaymentMethod}
            onAmountPaidChange={setAmountPaid}
            onPriceChange={cart.changePrice}
            onQuantityChange={cart.changeQuantity}
            onRemove={cart.removeProduct}
            onSaveDraft={() => requestSaveDraft()}
            onSaveAsNewDraft={() => requestSaveDraft(true)}
            open={cartOpen}
            paymentMethod={paymentMethod}
            total={cart.total}
          />
        </div>
      </div>
      <FloatingCartButton
        itemCount={cart.itemCount}
        onClick={() => setCartOpen((open) => !open)}
        open={cartOpen}
        total={cart.total}
      />
      {tierPromptAction && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/80 p-4">
          <section
            aria-labelledby="tier-confirm-title"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  className="text-lg font-bold text-white"
                  id="tier-confirm-title"
                >
                  Choose a sale price tier
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Every item currently has a custom price. Select the tier to
                  classify this{" "}
                  {tierPromptAction === "complete" ? "invoice" : "draft"}. Your
                  custom prices will stay unchanged.
                </p>
              </div>
              <button
                aria-label="Cancel"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                onClick={() => setTierPromptAction(null)}
                type="button"
              >
                <X aria-hidden="true" size={17} />
              </button>
            </div>
            <div className="mt-5 grid gap-2">
              {(
                [
                  { value: "retail", label: "Retail · R invoice" },
                  { value: "wholesale", label: "Wholesale · W invoice" },
                  {
                    value: "delivery-wholesale",
                    label: "Delivery wholesale · D invoice",
                  },
                ] as const
              ).map((tier) => (
                <button
                  className="flex h-11 items-center justify-between rounded-xl border border-slate-700 px-3 text-sm font-semibold text-slate-200 transition hover:border-blue-400 hover:bg-blue-500/10 hover:text-white"
                  key={tier.value}
                  onClick={() => {
                    cart.changePriceTier(tier.value);
                    const action = tierPromptAction;
                    setTierPromptAction(null);
                    if (action === "save") {
                      void saveDraft(false, tier.value);
                    } else if (action === "save-new") {
                      void saveDraft(true, tier.value);
                    } else {
                      void completeSale(tier.value);
                    }
                  }}
                  type="button"
                >
                  {tier.label}
                  <span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
      {invoiceSale && (
        <InvoiceModal
          onReturn={() => setInvoiceSale(null)}
          sale={invoiceSale}
        />
      )}
    </main>
  );
}
