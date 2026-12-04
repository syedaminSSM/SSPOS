import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { customer, saleOrder } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { getApiSession } from "@/lib/api-session";
import { createInvoiceNumber } from "@/lib/invoice-number";
import {
  parseAmountPaid,
  parseOrderInput,
  parsePaymentMethod,
} from "@/lib/sale-orders";

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/sales/[saleId]">,
) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to complete a sale." }, { status: 401 });
  }

  const { saleId } = await context.params;
  const body = await readJsonBody(request);
  if (!body.valid) {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const payload = body.value;
  const parsed = parseOrderInput(payload);
  if (!parsed.success) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }
  const paymentMethod =
    typeof payload === "object" && payload !== null && "paymentMethod" in payload
      ? parsePaymentMethod(payload.paymentMethod)
      : null;
  if (!paymentMethod) {
    return Response.json({ error: "Choose a payment method." }, { status: 400 });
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

  const [draft] = await db
    .select({ id: saleOrder.id, status: saleOrder.status })
    .from(saleOrder)
    .where(
      and(
        eq(saleOrder.id, saleId),
        eq(saleOrder.createdBy, session.user.id),
      ),
    )
    .limit(1);
  if (!draft || draft.status !== "draft") {
    return Response.json({ error: "Draft was not found or is no longer editable." }, { status: 404 });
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

  const now = new Date();
  const invoiceNumber = await createInvoiceNumber(parsed.data.pricingTier);
  await db
    .update(saleOrder)
    .set({
      customerId: parsed.data.customerId,
      status: "completed",
      items: JSON.stringify(parsed.data.items),
      total: parsed.total,
      paymentMethod,
      pricingTier: parsed.data.pricingTier,
      amountPaid,
      invoiceNumber,
      updatedAt: now,
      completedAt: now,
    })
    .where(eq(saleOrder.id, saleId));

  const [saleCustomer] = parsed.data.customerId
    ? await db
        .select({
          id: customer.id,
          name: customer.name,
          phone: customer.phone,
          email: customer.email,
          address: customer.address,
        })
        .from(customer)
        .where(eq(customer.id, parsed.data.customerId))
        .limit(1)
    : [];
  return Response.json({
    id: saleId,
    invoiceNumber,
    createdAt: now.toISOString(),
    cashier: {
      id: session.user.id,
      name: session.user.name ?? "Cashier",
    },
    customer: saleCustomer ?? null,
    items: parsed.data.items,
    pricingTier: parsed.data.pricingTier,
    paymentMethod,
    total: parsed.total,
    amountPaid,
    credit: Math.max(0, parsed.total - amountPaid),
  });
}
