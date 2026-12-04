import { products } from "@/app/sale/data";
import type {
  CartItemType,
  CartOrderUnit,
  ProductType,
  SalePriceTier,
} from "@/app/sale/types";

export type OrderInput = {
  customerId: string | null;
  items: CartItemType[];
  pricingTier: SalePriceTier;
};

const productById = new Map(products.map((product) => [product.id, product]));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parsePriceTier(value: unknown): SalePriceTier | null {
  return value === "retail" ||
    value === "wholesale" ||
    value === "delivery-wholesale"
    ? value
    : null;
}

export function parseAmountPaid(value: unknown, total: number): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > total
  ) {
    return null;
  }
  return Math.round(value * 100) / 100;
}

export function parseOrderInput(value: unknown):
  | { success: true; data: OrderInput; total: number }
  | { success: false; error: string } {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    return { success: false, error: "Order items are required." };
  }
  if (value.items.length === 0 || value.items.length > 200) {
    return { success: false, error: "An order must contain 1 to 200 products." };
  }

  if (
    value.customerId !== undefined &&
    value.customerId !== null &&
    (typeof value.customerId !== "string" || value.customerId.length > 100)
  ) {
    return { success: false, error: "Invalid customer." };
  }
  const pricingTier =
    value.pricingTier === undefined
      ? null
      : parsePriceTier(value.pricingTier);
  if (value.pricingTier !== undefined && !pricingTier) {
    return { success: false, error: "Choose a valid sale price tier." };
  }

  const items: CartItemType[] = [];

  for (const rawItem of value.items) {
    if (!isRecord(rawItem) || !isRecord(rawItem.product)) {
      return { success: false, error: "Invalid product in order." };
    }

    const productId = rawItem.product.id;
    const product =
      typeof productId === "string" ? productById.get(productId) : undefined;
    if (!product) {
      return { success: false, error: "A product in this order no longer exists." };
    }

    const quantity = rawItem.quantity;
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10000
    ) {
      return { success: false, error: `Invalid quantity for ${product.name}.` };
    }

    const submittedType = rawItem.type;
    if (
      submittedType !== "retail" &&
      submittedType !== "wholesale" &&
      submittedType !== "delivery-wholesale" &&
      submittedType !== "custom"
    ) {
      return { success: false, error: `Invalid price tier for ${product.name}.` };
    }
    const type =
      submittedType === "custom" ? "custom" : pricingTier ?? submittedType;

    const orderUnit = rawItem.orderUnit;
    if (orderUnit !== "pack" && orderUnit !== "bulk") {
      return { success: false, error: `Invalid order unit for ${product.name}.` };
    }

    let price: number;
    if (type === "custom") {
      if (
        typeof rawItem.price !== "number" ||
        !Number.isFinite(rawItem.price) ||
        rawItem.price < 0 ||
        rawItem.price > 10000000
      ) {
        return { success: false, error: `Invalid custom price for ${product.name}.` };
      }
      price = rawItem.price;
    } else {
      const packPrice: Record<Exclude<ProductType, "custom">, number> = {
        retail: product.retailPrice,
        wholesale: product.wholesalePrice,
        "delivery-wholesale": product.deliveryWholesalePrice,
      };
      price =
        packPrice[type] * (orderUnit === "bulk" ? product.bulkPackSize : 1);
    }

    items.push({ product, quantity, type, orderUnit, price });
  }

  const total = Math.round(
    items.reduce((sum, item) => sum + item.quantity * item.price, 0) * 100,
  ) / 100;
  const inferredTier = items.reduce<SalePriceTier | null>(
    (tier, item) =>
      tier ?? (item.type === "custom" ? null : item.type),
    null,
  );

  return {
    success: true,
    data: {
      customerId:
        typeof value.customerId === "string" ? value.customerId : null,
      items,
      pricingTier: pricingTier ?? inferredTier ?? "retail",
    },
    total,
  };
}

export function parsePaymentMethod(
  value: unknown,
): "cash" | "upi" | "card" | "credit" | null {
  return value === "cash" ||
    value === "upi" ||
    value === "card" ||
    value === "credit"
    ? value
    : null;
}

export function parseStoredItems(value: string): CartItemType[] {
  const parsed: unknown = JSON.parse(value);
  const validated = parseOrderInput({ items: parsed });
  if (!validated.success) {
    throw new Error(`Stored sale items are invalid: ${validated.error}`);
  }
  return validated.data.items;
}

export type { CartOrderUnit, ProductType };
