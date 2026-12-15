import { and, asc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import {
  brands,
  categories,
  products as catalogProducts,
  saleOrder,
  saleReturn,
} from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { getApiSession } from "@/lib/api-session";
import { parseStoredItems } from "@/lib/sale-orders";

type AdjustmentType = "none" | "refund" | "collect";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function canAccessSale(
  createdBy: string,
  role: string,
  userId: string,
) {
  return createdBy === userId || role === "admin" || role === "manager";
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/sales/[saleId]/returns">,
) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to view sale returns." }, { status: 401 });
  }

  const { saleId } = await context.params;
  const [sale] = await db
    .select({
      id: saleOrder.id,
      createdBy: saleOrder.createdBy,
      status: saleOrder.status,
      items: saleOrder.items,
      pricingTier: saleOrder.pricingTier,
    })
    .from(saleOrder)
    .where(eq(saleOrder.id, saleId))
    .limit(1);

  if (
    !sale ||
    sale.status !== "completed" ||
    !canAccessSale(sale.createdBy, session.user.appRole, session.user.id)
  ) {
    return Response.json({ error: "Completed sale was not found." }, { status: 404 });
  }

  const returns = await db
    .select({
      id: saleReturn.id,
      sourceItemIndex: saleReturn.sourceItemIndex,
      sourceProductId: saleReturn.sourceProductId,
      quantity: saleReturn.quantity,
      returnType: saleReturn.returnType,
      returnValue: saleReturn.returnValue,
      replacementProductId: saleReturn.replacementProductId,
      replacementQuantity: saleReturn.replacementQuantity,
      replacementValue: saleReturn.replacementValue,
      adjustmentType: saleReturn.adjustmentType,
      adjustmentAmount: saleReturn.adjustmentAmount,
      reason: saleReturn.reason,
      note: saleReturn.note,
      createdAt: saleReturn.createdAt,
    })
    .from(saleReturn)
    .where(eq(saleReturn.saleId, saleId))
    .orderBy(asc(saleReturn.createdAt));
  const saleItems = parseStoredItems(sale.items);
  const returnedQuantities = new Map<number, number>();
  for (const entry of returns) {
    returnedQuantities.set(
      entry.sourceItemIndex,
      (returnedQuantities.get(entry.sourceItemIndex) ?? 0) + entry.quantity,
    );
  }

  return Response.json({
    items: saleItems.map((item, index) => ({
      sourceItemIndex: index,
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      orderUnit: item.orderUnit,
      unitPrice: item.price,
      returnedQuantity: returnedQuantities.get(index) ?? 0,
    })),
    pricingTier: sale.pricingTier,
    returns: returns.map((entry) => ({
      ...entry,
      createdAt: entry.createdAt.toISOString(),
    })),
  });
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/sales/[saleId]/returns">,
) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to record a sale return." }, { status: 401 });
  }

  const { saleId } = await context.params;
  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value)) {
    return Response.json({ error: "Valid return details are required." }, { status: 400 });
  }

  const payload = body.value;
  const sourceItemIndex = payload.sourceItemIndex;
  const sourceProductId = payload.sourceProductId;
  const quantity = payload.quantity;
  const returnType = payload.returnType;
  const reason = payload.reason;
  const note = payload.note;
  const adjustmentType = payload.adjustmentType;
  const adjustmentAmount = payload.adjustmentAmount;

  if (
    typeof sourceItemIndex !== "number" ||
    !Number.isInteger(sourceItemIndex) ||
    typeof sourceProductId !== "string" ||
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 10000
  ) {
    return Response.json({ error: "Choose a product and valid return quantity." }, { status: 400 });
  }
  if (returnType !== "same" && returnType !== "different" && returnType !== "cash") {
    return Response.json({ error: "Choose a valid return option." }, { status: 400 });
  }
  if (
    reason !== "expired" &&
    reason !== "damaged" &&
    reason !== "wrong-item" &&
    reason !== "other"
  ) {
    return Response.json({ error: "Choose a return reason." }, { status: 400 });
  }
  if (
    note !== undefined &&
    note !== null &&
    (typeof note !== "string" || note.trim().length > 300)
  ) {
    return Response.json({ error: "Notes must be 300 characters or fewer." }, { status: 400 });
  }
  if (
    adjustmentType !== "none" &&
    adjustmentType !== "refund" &&
    adjustmentType !== "collect"
  ) {
    return Response.json({ error: "Choose a valid cash adjustment." }, { status: 400 });
  }
  if (
    typeof adjustmentAmount !== "number" ||
    !Number.isFinite(adjustmentAmount) ||
    adjustmentAmount < 0 ||
    adjustmentAmount > 100_000_000
  ) {
    return Response.json({ error: "Enter a valid cash adjustment amount." }, { status: 400 });
  }

  const result = db.transaction((tx) => {
    const [sale] = tx
      .select({
        id: saleOrder.id,
        createdBy: saleOrder.createdBy,
        status: saleOrder.status,
        items: saleOrder.items,
        pricingTier: saleOrder.pricingTier,
      })
      .from(saleOrder)
      .where(eq(saleOrder.id, saleId))
      .limit(1)
      .all();

    if (
      !sale ||
      sale.status !== "completed" ||
      !canAccessSale(sale.createdBy, session.user.appRole, session.user.id)
    ) {
      return { error: "Completed sale was not found.", status: 404 as const };
    }

    const saleItems = parseStoredItems(sale.items);
    const originalItem = saleItems[sourceItemIndex];
    if (!originalItem || originalItem.product.id !== sourceProductId) {
      return { error: "The selected product was not on this invoice.", status: 400 as const };
    }

    const allReturns = tx
      .select({
        sourceItemIndex: saleReturn.sourceItemIndex,
        sourceProductId: saleReturn.sourceProductId,
        quantity: saleReturn.quantity,
      })
      .from(saleReturn)
      .where(eq(saleReturn.saleId, saleId))
      .all();
    const purchasedQuantity = originalItem.quantity;
    const alreadyReturned = allReturns
      .filter((entry) => entry.sourceItemIndex === sourceItemIndex)
      .reduce((sum, entry) => sum + entry.quantity, 0);
    if (quantity > purchasedQuantity - alreadyReturned) {
      return {
        error: `Only ${purchasedQuantity - alreadyReturned} item(s) remain returnable.`,
        status: 409 as const,
      };
    }

    const returnValue = roundMoney(originalItem.price * quantity);
    let replacementProductId: string | null = null;
    let replacementQuantity: number | null = null;
    let replacementOrderUnit: "pack" | "bulk" | null = null;
    let replacementValue = 0;
    let recordedAdjustmentType: AdjustmentType = adjustmentType;
    const recordedAdjustmentAmount = roundMoney(adjustmentAmount);

    if (returnType === "same") {
      if (adjustmentType !== "none" || recordedAdjustmentAmount !== 0) {
        return {
          error: "A same-product replacement cannot include a cash adjustment.",
          status: 400 as const,
        };
      }
      replacementProductId = originalItem.product.id;
      replacementQuantity = quantity;
      replacementOrderUnit = originalItem.orderUnit;
      replacementValue = returnValue;
    } else if (returnType === "different") {
      const requestedProductId = payload.replacementProductId;
      const requestedQuantity = payload.replacementQuantity;
      const requestedOrderUnit = payload.replacementOrderUnit;
      if (
        typeof requestedProductId !== "string" ||
        !Number.isInteger(requestedQuantity) ||
        typeof requestedQuantity !== "number" ||
        requestedQuantity < 1 ||
        requestedQuantity > 10000 ||
        (requestedOrderUnit !== "pack" && requestedOrderUnit !== "bulk")
      ) {
        return {
          error: "Choose a replacement product, quantity, and unit.",
          status: 400 as const,
        };
      }
      const [replacementProduct] = tx
        .select({
          product: catalogProducts,
        })
        .from(catalogProducts)
        .innerJoin(brands, eq(catalogProducts.brandId, brands.id))
        .innerJoin(categories, eq(catalogProducts.categoryId, categories.id))
        .where(
          and(
            eq(catalogProducts.id, requestedProductId),
            eq(catalogProducts.isActive, true),
            eq(brands.isActive, true),
            eq(categories.isActive, true),
          ),
        )
        .limit(1)
        .all();
      if (!replacementProduct) {
        return { error: "The replacement product was not found.", status: 400 as const };
      }
      const pricePaise =
        sale.pricingTier === "wholesale"
          ? replacementProduct.product.wholesalePricePaise
          : sale.pricingTier === "delivery-wholesale"
            ? replacementProduct.product.deliveryWholesalePricePaise
            : replacementProduct.product.retailPricePaise;
      const unitPrice =
        (pricePaise / 100) *
        (requestedOrderUnit === "bulk"
          ? replacementProduct.product.bulkPackSize
          : 1);
      if (
        (adjustmentType === "none" && recordedAdjustmentAmount !== 0) ||
        (adjustmentType !== "none" && recordedAdjustmentAmount <= 0)
      ) {
        return {
          error: "Enter a positive amount for a cash refund or collection.",
          status: 400 as const,
        };
      }
      replacementProductId = requestedProductId;
      replacementQuantity = requestedQuantity;
      replacementOrderUnit = requestedOrderUnit;
      replacementValue = roundMoney(unitPrice * requestedQuantity);
    } else {
      if (
        adjustmentType !== "refund" ||
        recordedAdjustmentAmount <= 0 ||
        recordedAdjustmentAmount > returnValue
      ) {
        return {
          error: `Cash refund must be greater than zero and no more than ₹${returnValue.toFixed(2)}.`,
          status: 400 as const,
        };
      }
      recordedAdjustmentType = "refund";
    }

    const now = new Date();
    const [savedReturn] = tx
      .insert(saleReturn)
      .values({
        id: randomUUID(),
        saleId,
        createdBy: session.user.id,
        sourceItemIndex,
        sourceProductId,
        quantity,
        returnType,
        returnValue,
        replacementProductId,
        replacementQuantity,
        replacementOrderUnit,
        replacementValue,
        adjustmentType: recordedAdjustmentType,
        adjustmentAmount: recordedAdjustmentAmount,
        reason,
        note: typeof note === "string" && note.trim() ? note.trim() : null,
        createdAt: now,
      })
      .returning({
        id: saleReturn.id,
        quantity: saleReturn.quantity,
        returnType: saleReturn.returnType,
        returnValue: saleReturn.returnValue,
        replacementProductId: saleReturn.replacementProductId,
        replacementQuantity: saleReturn.replacementQuantity,
        replacementValue: saleReturn.replacementValue,
        adjustmentType: saleReturn.adjustmentType,
        adjustmentAmount: saleReturn.adjustmentAmount,
        reason: saleReturn.reason,
        note: saleReturn.note,
        createdAt: saleReturn.createdAt,
      })
      .all();

    return {
      return: {
        ...savedReturn,
        createdAt: savedReturn.createdAt.toISOString(),
      },
    };
  });

  if ("error" in result) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json(result, { status: 201 });
}
