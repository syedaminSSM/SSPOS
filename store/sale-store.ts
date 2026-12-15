"use client";

import { create } from "zustand";
import type {
  CartItemType,
  CartOrderUnit,
  Customer,
  DeliveryStatus,
  PaymentMethod,
  Product,
  SalePriceTier,
} from "@/app/sale/types";

type CachedSaleState = {
  items: CartItemType[];
  priceTier: SalePriceTier;
  customer: Customer | null;
  paymentMethod: PaymentMethod;
  amountPaid: number | null;
  activeDraftId: string | null;
};

type SaleStore = CachedSaleState & {
  ownerId: string | null;
  setOwner: (ownerId: string) => void;
  setCustomer: (customer: Customer | null) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setAmountPaid: (amount: number | null) => void;
  addProduct: (product: Product) => void;
  removeProduct: (productId: string) => void;
  changeQuantity: (productId: string, quantity: number) => void;
  changePrice: (productId: string, price: number) => void;
  changeOrderUnit: (productId: string, orderUnit: CartOrderUnit) => void;
  setDeliveryStatus: (productId: string, status: DeliveryStatus) => void;
  changePriceTier: (tier: SalePriceTier) => void;
  replaceItems: (
    items: CartItemType[],
    tier: SalePriceTier,
    draftId?: string | null,
  ) => void;
  setActiveDraftId: (draftId: string | null) => void;
  clear: () => void;
  startNewSale: () => void;
};

const initialSaleState: CachedSaleState = {
  items: [],
  priceTier: "retail",
  customer: null,
  paymentMethod: "cash",
  amountPaid: null,
  activeDraftId: null,
};

const cacheVersion = 1;
const cachePrefix = "ss-pos-sale-v1:";

function getTierPrice(product: Product, tier: SalePriceTier) {
  if (tier === "wholesale") return product.wholesalePrice;
  if (tier === "delivery-wholesale") return product.deliveryWholesalePrice;
  return product.retailPrice;
}

function getCacheKey(ownerId: string) {
  return `${cachePrefix}${encodeURIComponent(ownerId)}`;
}

function isCachedSaleState(value: unknown): value is CachedSaleState {
  if (typeof value !== "object" || value === null) return false;
  const cached = value as Partial<CachedSaleState>;
  return (
    Array.isArray(cached.items) &&
    (cached.priceTier === "retail" ||
      cached.priceTier === "wholesale" ||
      cached.priceTier === "delivery-wholesale") &&
    (cached.customer === null || typeof cached.customer === "object") &&
    (cached.paymentMethod === "cash" ||
      cached.paymentMethod === "upi" ||
      cached.paymentMethod === "card" ||
      cached.paymentMethod === "credit") &&
    (cached.amountPaid === null || typeof cached.amountPaid === "number") &&
    (cached.activeDraftId === null ||
      typeof cached.activeDraftId === "string")
  );
}

function persistSaleState(state: SaleStore) {
  if (!state.ownerId || typeof window === "undefined") return;
  const cached: CachedSaleState = {
    items: state.items,
    priceTier: state.priceTier,
    customer: state.customer,
    paymentMethod: state.paymentMethod,
    amountPaid: state.amountPaid,
    activeDraftId: state.activeDraftId,
  };
  try {
    window.localStorage.setItem(
      getCacheKey(state.ownerId),
      JSON.stringify({ version: cacheVersion, state: cached }),
    );
  } catch (error) {
    console.error("Could not cache the current sale locally.", error);
  }
}

function setSaleState(
  set: (partial: Partial<SaleStore>) => void,
  get: () => SaleStore,
  partial: Partial<CachedSaleState>,
) {
  set(partial);
  persistSaleState(get());
}

export const useSaleStore = create<SaleStore>((set, get) => ({
  ...initialSaleState,
  ownerId: null,

  setOwner: (ownerId) => {
    if (get().ownerId === ownerId) return;
    let restored = initialSaleState;
    try {
      const raw =
        typeof window === "undefined"
          ? null
          : window.localStorage.getItem(getCacheKey(ownerId));
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (
          typeof parsed === "object" &&
          parsed !== null &&
          "version" in parsed &&
          parsed.version === cacheVersion &&
          "state" in parsed &&
          isCachedSaleState(parsed.state)
        ) {
          restored = {
            ...parsed.state,
            items: parsed.state.items.map((item) => ({
              ...item,
              deliveryStatus:
                item.deliveryStatus === "ready" ||
                item.deliveryStatus === "delivered"
                  ? item.deliveryStatus
                  : "unchecked",
            })),
          };
        }
      }
    } catch (error) {
      console.error("Could not restore the cached sale.", error);
    }
    set({ ...restored, ownerId });
  },

  setCustomer: (customer) => setSaleState(set, get, { customer }),
  setPaymentMethod: (paymentMethod) =>
    setSaleState(set, get, { paymentMethod }),
  setAmountPaid: (amountPaid) => setSaleState(set, get, { amountPaid }),

  addProduct: (product) => {
    const current = get();
    const existing = current.items.find((item) => item.product.id === product.id);
    const items = existing
      ? current.items.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                deliveryStatus: "unchecked" as const,
              }
            : item,
        )
      : [
          ...current.items,
          {
            product,
            quantity: 1,
            type: current.priceTier,
            orderUnit: "pack" as const,
            price: getTierPrice(product, current.priceTier),
            deliveryStatus: "unchecked" as const,
          },
        ];
    setSaleState(set, get, { items });
  },

  removeProduct: (productId) => {
    const items = get().items.filter((item) => item.product.id !== productId);
    setSaleState(set, get, { items });
  },

  changeQuantity: (productId, quantity) => {
    const items =
      quantity < 1
        ? get().items.filter((item) => item.product.id !== productId)
        : get().items.map((item) =>
            item.product.id === productId && item.quantity !== quantity
              ? { ...item, quantity, deliveryStatus: "unchecked" as const }
              : item,
          );
    setSaleState(set, get, { items });
  },

  changePrice: (productId, price) => {
    if (!Number.isFinite(price) || price < 0) return;
    const items = get().items.map((item) =>
      item.product.id === productId &&
      (item.price !== price || item.type !== "custom")
        ? {
            ...item,
            type: "custom" as const,
            price,
            deliveryStatus: "unchecked" as const,
          }
        : item,
    );
    setSaleState(set, get, { items });
  },

  changeOrderUnit: (productId, orderUnit) => {
    const items = get().items.map((item) => {
      if (item.product.id !== productId || item.orderUnit === orderUnit) {
        return item;
      }
      const previousMultiplier =
        item.orderUnit === "bulk" ? item.product.bulkPackSize : 1;
      const nextMultiplier =
        orderUnit === "bulk" ? item.product.bulkPackSize : 1;
      const price =
        item.type === "custom"
          ? (item.price / previousMultiplier) * nextMultiplier
          : getTierPrice(item.product, item.type) * nextMultiplier;
      return { ...item, orderUnit, price, deliveryStatus: "unchecked" as const };
    });
    setSaleState(set, get, { items });
  },

  changePriceTier: (priceTier) => {
    const items = get().items.map((item) =>
      item.type === "custom" || item.type === priceTier
        ? item
        : {
            ...item,
            type: priceTier,
            deliveryStatus: "unchecked" as const,
            price:
              getTierPrice(item.product, priceTier) *
              (item.orderUnit === "bulk" ? item.product.bulkPackSize : 1),
          },
    );
    setSaleState(set, get, {
      items,
      priceTier,
    });
  },

  setDeliveryStatus: (productId, deliveryStatus) => {
    const items = get().items.map((item) =>
      item.product.id === productId
        ? { ...item, deliveryStatus }
        : item,
    );
    setSaleState(set, get, { items });
  },

  replaceItems: (items, priceTier, activeDraftId = null) =>
    setSaleState(set, get, {
      items,
      priceTier,
      activeDraftId,
    }),

  setActiveDraftId: (activeDraftId) =>
    setSaleState(set, get, { activeDraftId }),

  clear: () =>
    setSaleState(set, get, {
      ...initialSaleState,
    }),

  startNewSale: () =>
    setSaleState(set, get, {
      ...initialSaleState,
    }),
}));

export function getSaleTotals(items: CartItemType[]) {
  return {
    total:
      Math.round(
        items.reduce((sum, item) => sum + item.quantity * item.price, 0) * 100,
      ) / 100,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    quantities: items.reduce<Record<string, number>>((result, item) => {
      result[item.product.id] = item.quantity;
      return result;
    }, {}),
  };
}
