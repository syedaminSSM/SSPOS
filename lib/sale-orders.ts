import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, products, subCategories } from "@/db/schema";
import { toCatalogProduct } from "@/lib/catalog";
import type {
  CartItemType,
  CartOrderUnit,
  DeliveryStatus,
  ProductType,
  SalePriceTier,
} from "@/app/sale/types";

export type OrderInput = {
  customerId: string | null;
  items: CartItemType[];
  pricingTier: SalePriceTier;
};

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

export async function parseOrderInput(value: unknown):
  Promise<
  | { success: true; data: OrderInput; total: number }
  | { success: false; error: string }
  > {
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

  const rawItems: {
    value: Record<string, unknown> & { product: Record<string, unknown> };
    productId: string;
  }[] = [];
  const productIds = new Set<string>();
  for (const rawItem of value.items) {
    if (!isRecord(rawItem) || !isRecord(rawItem.product)) {
      return { success: false, error: "Invalid product in order." };
    }
    const productId = rawItem.product.id;
    if (typeof productId !== "string" || productId.length > 100) {
      return { success: false, error: "Invalid product in order." };
    }
    productIds.add(productId);
    rawItems.push({ value: { ...rawItem, product: rawItem.product }, productId });
  }
  const productRows = await db
    .select({
      product: products,
      brandName: brands.name,
      categoryName: categories.name,
      subCategoryName: subCategories.name,
    })
    .from(products)
    .innerJoin(brands, eq(products.brandId, brands.id))
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(subCategories, eq(products.subCategoryId, subCategories.id))
    .where(
      and(
        inArray(products.id, [...productIds]),
        eq(products.isActive, true),
        eq(brands.isActive, true),
        eq(categories.isActive, true),
      ),
    );
  const productById = new Map(
    productRows.map((row) => [
      row.product.id,
      toCatalogProduct({
        ...row.product,
        brandName: row.brandName,
        categoryName: row.categoryName,
        subCategoryName: row.subCategoryName,
      }),
    ]),
  );
  const items: CartItemType[] = [];

  for (const { value: rawItem, productId } of rawItems) {
    const product = productById.get(productId);
    if (!product) {
      return {
        success: false,
        error: "A product in this order is unavailable or no longer active.",
      };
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
    const deliveryStatus = rawItem.deliveryStatus ?? "unchecked";
    if (
      deliveryStatus !== "unchecked" &&
      deliveryStatus !== "ready" &&
      deliveryStatus !== "delivered"
    ) {
      return { success: false, error: `Invalid delivery status for ${product.name}.` };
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

    items.push({ product, quantity, type, orderUnit, price, deliveryStatus });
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
  if (!Array.isArray(parsed)) {
    throw new Error("Stored sale items are invalid: expected an array.");
  }
  return parsed.map((rawItem, index) => {
    if (
      !isRecord(rawItem) ||
      !isRecord(rawItem.product) ||
      typeof rawItem.product.id !== "string" ||
      typeof rawItem.product.name !== "string" ||
      typeof rawItem.product.brand !== "string" ||
      typeof rawItem.product.category !== "string" ||
      typeof rawItem.product.image !== "string" ||
      typeof rawItem.product.unit !== "string" ||
      typeof rawItem.product.mrp !== "number" ||
      !Number.isFinite(rawItem.product.mrp) ||
      typeof rawItem.product.bulkPackSize !== "number" ||
      !Number.isInteger(rawItem.product.bulkPackSize) ||
      rawItem.product.bulkPackSize < 1 ||
      typeof rawItem.quantity !== "number" ||
      !Number.isInteger(rawItem.quantity) ||
      rawItem.quantity < 1 ||
      typeof rawItem.price !== "number" ||
      !Number.isFinite(rawItem.price) ||
      (rawItem.deliveryStatus !== undefined &&
        rawItem.deliveryStatus !== "unchecked" &&
        rawItem.deliveryStatus !== "ready" &&
        rawItem.deliveryStatus !== "delivered") ||
      (rawItem.type !== "retail" &&
        rawItem.type !== "wholesale" &&
        rawItem.type !== "delivery-wholesale" &&
        rawItem.type !== "custom") ||
      (rawItem.orderUnit !== "pack" && rawItem.orderUnit !== "bulk")
    ) {
      throw new Error(`Stored sale item ${index + 1} is invalid.`);
    }
    return {
      ...(rawItem as CartItemType),
      deliveryStatus:
        (rawItem.deliveryStatus as DeliveryStatus | undefined) ?? "unchecked",
    };
  });
}

export type { CartOrderUnit, ProductType };
