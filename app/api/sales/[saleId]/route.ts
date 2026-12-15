import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { customer, customerCreditPayment, saleOrder } from "@/db/schema";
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
  const parsed = await parseOrderInput(payload);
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
  const includePreviousCredit =
    typeof payload === "object" &&
    payload !== null &&
    "includePreviousCredit" in payload &&
    payload.includePreviousCredit === true;
  const requestedAmount =
    typeof payload === "object" &&
    payload !== null &&
    "amountPaid" in payload
      ? payload.amountPaid
      : paymentMethod === "credit"
        ? 0
        : parsed.total;
  if (includePreviousCredit && !parsed.data.customerId) {
    return Response.json(
      { error: "Select a customer before including previous credit." },
      { status: 400 },
    );
  }

  let previousCreditBalance = 0;
  if (includePreviousCredit && parsed.data.customerId) {
    const [creditSales, creditPayments] = await Promise.all([
      db
        .select({
          total: saleOrder.total,
          amountPaid: saleOrder.amountPaid,
        })
        .from(saleOrder)
        .where(
          and(
            eq(saleOrder.customerId, parsed.data.customerId),
            eq(saleOrder.status, "completed"),
          ),
        ),
      db
        .select({ amount: customerCreditPayment.amount })
        .from(customerCreditPayment)
        .where(eq(customerCreditPayment.customerId, parsed.data.customerId)),
    ]);
    previousCreditBalance = Math.max(
      0,
      Math.round(
        (creditSales.reduce(
          (sum, sale) => sum + Math.max(0, sale.total - sale.amountPaid),
          0,
        ) -
          creditPayments.reduce((sum, payment) => sum + payment.amount, 0)) *
          100,
      ) / 100,
    );
  }

  const amountPaid = includePreviousCredit
    ? typeof requestedAmount === "number" &&
      Number.isFinite(requestedAmount) &&
      requestedAmount >= 0 &&
      requestedAmount <= parsed.total + previousCreditBalance
      ? Math.round(requestedAmount * 100) / 100
      : null
    : parseAmountPaid(requestedAmount, parsed.total);
  if (amountPaid === null) {
    return Response.json(
      {
        error: includePreviousCredit
          ? `Paid amount must be between zero and the combined amount due of ₹${(parsed.total + previousCreditBalance).toFixed(2)}.`
          : "Amount paid must be between zero and the order total.",
      },
      { status: 400 },
    );
  }
  if (includePreviousCredit && paymentMethod === "credit" && amountPaid > 0) {
    return Response.json(
      { error: "Choose Cash, UPI, or Card to record a credit payment." },
      { status: 400 },
    );
  }
  if (
    amountPaid < parsed.total &&
    !parsed.data.customerId &&
    !includePreviousCredit
  ) {
    return Response.json(
      { error: "Select a customer to record an outstanding credit balance." },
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
  const completion = db.transaction((tx) => {
    let currentCreditBalance = 0;
    if (includePreviousCredit && parsed.data.customerId) {
      const currentSales = tx
        .select({
          total: saleOrder.total,
          amountPaid: saleOrder.amountPaid,
        })
        .from(saleOrder)
        .where(
          and(
            eq(saleOrder.customerId, parsed.data.customerId),
            eq(saleOrder.status, "completed"),
          ),
        )
        .all();
      const currentPayments = tx
        .select({ amount: customerCreditPayment.amount })
        .from(customerCreditPayment)
        .where(eq(customerCreditPayment.customerId, parsed.data.customerId))
        .all();
      currentCreditBalance = Math.max(
        0,
        Math.round(
          (currentSales.reduce(
            (sum, sale) => sum + Math.max(0, sale.total - sale.amountPaid),
            0,
          ) -
            currentPayments.reduce((sum, payment) => sum + payment.amount, 0)) *
            100,
        ) / 100,
      );
    }

    if (amountPaid > parsed.total + currentCreditBalance) {
      return {
        error: "The customer credit balance changed. Refresh the cart and try again.",
      };
    }

    const previousCreditPaid = includePreviousCredit
      ? Math.min(amountPaid, currentCreditBalance)
      : 0;
    const saleAmountPaid = Math.min(
      parsed.total,
      Math.max(0, amountPaid - previousCreditPaid),
    );

    const [updated] = tx
      .update(saleOrder)
      .set({
        customerId: parsed.data.customerId,
        status: "completed",
        items: JSON.stringify(parsed.data.items),
        total: parsed.total,
        paymentMethod,
        pricingTier: parsed.data.pricingTier,
        amountPaid: saleAmountPaid,
        invoiceNumber,
        updatedAt: now,
        completedAt: now,
      })
      .where(
        and(
          eq(saleOrder.id, saleId),
          eq(saleOrder.createdBy, session.user.id),
          eq(saleOrder.status, "draft"),
        ),
      )
      .returning({ id: saleOrder.id })
      .all();

    if (!updated) {
      return { error: "Draft was not found or is no longer editable." };
    }

    if (previousCreditPaid > 0 && parsed.data.customerId) {
      tx.insert(customerCreditPayment)
        .values({
          id: randomUUID(),
          customerId: parsed.data.customerId,
          createdBy: session.user.id,
          amount: previousCreditPaid,
          paymentMethod:
            paymentMethod === "credit" ? "cash" : paymentMethod,
          note: `Collected at checkout with invoice ${invoiceNumber}`,
          createdAt: now,
        })
        .run();
    }

    return { saleAmountPaid };
  });
  if ("error" in completion) {
    return Response.json({ error: completion.error }, { status: 409 });
  }
  const saleAmountPaid = completion.saleAmountPaid;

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
    amountPaid: saleAmountPaid,
    credit: Math.max(0, parsed.total - saleAmountPaid),
  });
}
