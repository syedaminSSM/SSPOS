import { and, desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { customer, customerCreditPayment, saleOrder, user } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { getApiSession } from "@/lib/api-session";

type SettlementMethod = "cash" | "upi" | "card";

function isSettlementMethod(value: unknown): value is SettlementMethod {
  return value === "cash" || value === "upi" || value === "card";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/customers/[customerId]/credits">,
) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to view customer credit." }, { status: 401 });
  }

  const { customerId } = await context.params;
  const [selectedCustomer] = await db
    .select({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
    })
    .from(customer)
    .where(eq(customer.id, customerId))
    .limit(1);
  if (!selectedCustomer) {
    return Response.json({ error: "Customer was not found." }, { status: 404 });
  }

  const [sales, payments] = await Promise.all([
    db
      .select({
        id: saleOrder.id,
        invoiceNumber: saleOrder.invoiceNumber,
        total: saleOrder.total,
        amountPaid: saleOrder.amountPaid,
        createdAt: saleOrder.completedAt,
        cashierName: user.name,
      })
      .from(saleOrder)
      .innerJoin(user, eq(saleOrder.createdBy, user.id))
      .where(
        and(
          eq(saleOrder.customerId, customerId),
          eq(saleOrder.status, "completed"),
        ),
      ),
    db
      .select({
        id: customerCreditPayment.id,
        amount: customerCreditPayment.amount,
        paymentMethod: customerCreditPayment.paymentMethod,
        note: customerCreditPayment.note,
        createdAt: customerCreditPayment.createdAt,
        cashierName: user.name,
      })
      .from(customerCreditPayment)
      .innerJoin(user, eq(customerCreditPayment.createdBy, user.id))
      .where(eq(customerCreditPayment.customerId, customerId))
      .orderBy(desc(customerCreditPayment.createdAt)),
  ]);

  const creditSales = sales
    .map((sale) => ({
      id: sale.id,
      type: "sale" as const,
      invoiceNumber:
        sale.invoiceNumber ?? `INV-${sale.id.slice(-8).toUpperCase()}`,
      amount: roundMoney(Math.max(0, sale.total - sale.amountPaid)),
      paymentMethod: null,
      note: null,
      createdAt: sale.createdAt?.toISOString() ?? new Date(0).toISOString(),
      cashierName: sale.cashierName,
    }))
    .filter((entry) => entry.amount > 0);

  const settlementEntries = payments.map((payment) => ({
    id: payment.id,
    type: "payment" as const,
    invoiceNumber: null,
    amount: roundMoney(payment.amount),
    paymentMethod: payment.paymentMethod,
    note: payment.note,
    createdAt: payment.createdAt.toISOString(),
    cashierName: payment.cashierName,
  }));
  const transactions = [...creditSales, ...settlementEntries].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  );
  const totalCredit = roundMoney(
    creditSales.reduce((sum, entry) => sum + entry.amount, 0),
  );
  const totalSettled = roundMoney(
    settlementEntries.reduce((sum, entry) => sum + entry.amount, 0),
  );

  return Response.json({
    customer: selectedCustomer,
    totalCredit,
    totalSettled,
    balance: roundMoney(Math.max(0, totalCredit - totalSettled)),
    transactions,
  });
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/customers/[customerId]/credits">,
) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to settle customer credit." }, { status: 401 });
  }

  const { customerId } = await context.params;
  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value)) {
    return Response.json({ error: "Valid settlement details are required." }, { status: 400 });
  }

  const { amount, paymentMethod, note } = body.value;
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 100_000_000
  ) {
    return Response.json({ error: "Enter a valid payment amount." }, { status: 400 });
  }
  if (
    !isSettlementMethod(paymentMethod)
  ) {
    return Response.json({ error: "Choose Cash, UPI, or Card." }, { status: 400 });
  }
  if (
    note !== undefined &&
    note !== null &&
    (typeof note !== "string" || note.trim().length > 300)
  ) {
    return Response.json({ error: "Notes must be 300 characters or fewer." }, { status: 400 });
  }

  const roundedAmount = roundMoney(amount);
  if (roundedAmount <= 0) {
    return Response.json({ error: "Payment must be at least ₹0.01." }, { status: 400 });
  }

  const result = db.transaction((tx) => {
    const [selectedCustomer] = tx
      .select({ id: customer.id })
      .from(customer)
      .where(eq(customer.id, customerId))
      .limit(1)
      .all();
    if (!selectedCustomer) return { error: "Customer was not found.", status: 404 as const };

    const creditSales = tx
      .select({
        total: saleOrder.total,
        amountPaid: saleOrder.amountPaid,
      })
      .from(saleOrder)
      .where(
        and(
          eq(saleOrder.customerId, customerId),
          eq(saleOrder.status, "completed"),
        ),
      )
      .all();
    const existingPayments = tx
      .select({ amount: customerCreditPayment.amount })
      .from(customerCreditPayment)
      .where(eq(customerCreditPayment.customerId, customerId))
      .all();
    const due = roundMoney(
      creditSales.reduce(
        (sum, sale) => sum + Math.max(0, sale.total - sale.amountPaid),
        0,
      ) - existingPayments.reduce((sum, payment) => sum + payment.amount, 0),
    );

    if (roundedAmount > due) {
      return {
        error: `Payment exceeds the outstanding balance of ₹${Math.max(0, due).toFixed(2)}.`,
        status: 409 as const,
      };
    }

    const now = new Date();
    const [payment] = tx
      .insert(customerCreditPayment)
      .values({
        id: randomUUID(),
        customerId,
        createdBy: session.user.id,
        amount: roundedAmount,
        paymentMethod,
        note: typeof note === "string" && note.trim() ? note.trim() : null,
        createdAt: now,
      })
      .returning({
        id: customerCreditPayment.id,
        amount: customerCreditPayment.amount,
        paymentMethod: customerCreditPayment.paymentMethod,
        note: customerCreditPayment.note,
        createdAt: customerCreditPayment.createdAt,
      })
      .all();

    return {
      payment,
      balance: roundMoney(due - roundedAmount),
    };
  });

  if ("error" in result) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json({
    payment: {
      ...result.payment,
      createdAt: result.payment.createdAt.toISOString(),
    },
    balance: result.balance,
  }, { status: 201 });
}
