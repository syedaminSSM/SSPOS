import { and, desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { customer, saleOrder } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { getApiSession } from "@/lib/api-session";
import {
  parseOrderInput,
  parseAmountPaid,
  parsePaymentMethod,
  parseStoredItems,
} from "@/lib/sale-orders";

export async function GET() {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to view drafts." }, { status: 401 });
  }

  const rows = await db
    .select({
      id: saleOrder.id,
      customerId: saleOrder.customerId,
      items: saleOrder.items,
      total: saleOrder.total,
      paymentMethod: saleOrder.paymentMethod,
      pricingTier: saleOrder.pricingTier,
      amountPaid: saleOrder.amountPaid,
      updatedAt: saleOrder.updatedAt,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerEmail: customer.email,
      customerAddress: customer.address,
    })
    .from(saleOrder)
    .leftJoin(customer, eq(saleOrder.customerId, customer.id))
    .where(
      and(
        eq(saleOrder.createdBy, session.user.id),
        eq(saleOrder.status, "draft"),
      ),
    )
    .orderBy(desc(saleOrder.updatedAt));

  return Response.json({
    drafts: rows.map((row) => ({
      id: row.id,
      total: row.total,
      items: parseStoredItems(row.items),
      paymentMethod: row.paymentMethod ?? "cash",
      pricingTier: row.pricingTier,
      amountPaid: row.amountPaid,
      updatedAt: row.updatedAt.toISOString(),
      customer: row.customerId
        ? {
            id: row.customerId,
            name: row.customerName ?? "",
            phone: row.customerPhone ?? "",
            email: row.customerEmail,
            address: row.customerAddress,
          }
        : null,
    })),
  });
}

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to save a draft." }, { status: 401 });
  }

  const body = await readJsonBody(request);
  if (!body.valid) {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const payload = body.value;
  const parsed = await parseOrderInput(payload);
  if (!parsed.success) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }
  const paymentMethod =
    typeof payload === "object" && payload !== null && "paymentMethod" in payload
      ? parsePaymentMethod(payload.paymentMethod)
      : "cash";
  if (!paymentMethod) {
    return Response.json({ error: "Choose a valid payment method." }, { status: 400 });
  }
  const amountPaid =
    typeof payload === "object" && payload !== null && "amountPaid" in payload
      ? parseAmountPaid(payload.amountPaid, parsed.total)
      : paymentMethod === "credit"
        ? 0
        : parsed.total;
  if (amountPaid === null) {
    return Response.json(
      { error: "Amount paid must be between zero and the order total." },
      { status: 400 },
    );
  }

  if (parsed.data.customerId) {
    const [ownedCustomer] = await db
      .select({ id: customer.id })
      .from(customer)
      .where(
        eq(customer.id, parsed.data.customerId),
      )
      .limit(1);
    if (!ownedCustomer) {
      return Response.json({ error: "Selected customer was not found." }, { status: 404 });
    }
  }

  const requestedId =
    typeof payload === "object" && payload !== null && "id" in payload &&
    typeof payload.id === "string"
      ? payload.id
      : null;
  const now = new Date();

  if (requestedId) {
    const [existing] = await db
      .select({ id: saleOrder.id, status: saleOrder.status })
      .from(saleOrder)
      .where(
        and(
          eq(saleOrder.id, requestedId),
          eq(saleOrder.createdBy, session.user.id),
        ),
      )
      .limit(1);
    if (!existing || existing.status !== "draft") {
      return Response.json({ error: "Draft was not found or is no longer editable." }, { status: 404 });
    }

    const [updated] = await db
      .update(saleOrder)
      .set({
        customerId: parsed.data.customerId,
        items: JSON.stringify(parsed.data.items),
        total: parsed.total,
        paymentMethod,
        pricingTier: parsed.data.pricingTier,
        amountPaid,
        updatedAt: now,
      })
      .where(
        and(
          eq(saleOrder.id, requestedId),
          eq(saleOrder.createdBy, session.user.id),
          eq(saleOrder.status, "draft"),
        ),
      )
      .returning({ id: saleOrder.id });
    if (!updated) {
      return Response.json(
        { error: "Draft was not found or is no longer editable." },
        { status: 404 },
      );
    }
    return Response.json({ id: requestedId, total: parsed.total });
  }

  const id = randomUUID();
  await db.insert(saleOrder).values({
    id,
    createdBy: session.user.id,
    customerId: parsed.data.customerId,
    status: "draft",
    items: JSON.stringify(parsed.data.items),
    total: parsed.total,
    paymentMethod,
    pricingTier: parsed.data.pricingTier,
    amountPaid,
    createdAt: now,
    updatedAt: now,
  });

  return Response.json({ id, total: parsed.total }, { status: 201 });
}
