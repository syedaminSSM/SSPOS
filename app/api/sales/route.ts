import {
  and,
  count,
  desc,
  eq,
  gte,
  like,
  lt,
  or,
} from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import {
  customer,
  customerCreditPayment,
  saleOrder,
  user,
} from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { getApiSession } from "@/lib/api-session";
import { createInvoiceNumber } from "@/lib/invoice-number";
import {
  parseAmountPaid,
  parseOrderInput,
  parsePaymentMethod,
  parsePriceTier,
  parseStoredItems,
} from "@/lib/sale-orders";

const cashierUser = alias(user, "sale_cashier");
const pageSize = 50;

function parseDateBoundary(value: string | null, endOfDay: boolean) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined;
  }
  if (endOfDay) date.setUTCDate(date.getUTCDate() + 1);
  return date;
}

export async function GET(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to view sales." }, { status: 401 });
  }

  const searchParams = new URL(request.url).searchParams;
  const requestedTier = searchParams.get("priceTier");
  const priceTier = requestedTier ? parsePriceTier(requestedTier) : null;
  if (requestedTier && !priceTier) {
    return Response.json(
      { error: "Choose a valid sale price tier." },
      { status: 400 },
    );
  }

  const requestedPaymentMethod = searchParams.get("paymentMethod");
  const paymentMethod = requestedPaymentMethod
    ? parsePaymentMethod(requestedPaymentMethod)
    : null;
  if (requestedPaymentMethod && !paymentMethod) {
    return Response.json(
      { error: "Choose a valid payment method." },
      { status: 400 },
    );
  }

  const from = parseDateBoundary(searchParams.get("dateFrom"), false);
  const until = parseDateBoundary(searchParams.get("dateTo"), true);
  if (from === undefined || until === undefined || (from && until && from >= until)) {
    return Response.json({ error: "Choose a valid date range." }, { status: 400 });
  }

  const requestedPage = Number(searchParams.get("page") ?? "1");
  const maxPage = 1_000;
  if (
    !Number.isSafeInteger(requestedPage) ||
    requestedPage < 1 ||
    requestedPage > maxPage
  ) {
    return Response.json(
      { error: `Page number must be between 1 and ${maxPage}.` },
      { status: 400 },
    );
  }

  const canViewAllCashiers =
    session.user.appRole === "admin" || session.user.appRole === "manager";
  const requestedCashierId = searchParams.get("cashierId");
  if (requestedCashierId && !canViewAllCashiers) {
    return Response.json(
      { error: "Only managers and admins can filter by cashier." },
      { status: 403 },
    );
  }
  const requestedCustomerId = searchParams.get("customerId");
  const search = searchParams.get("search")?.trim().slice(0, 100);
  const invoiceSearch = search?.replace(/^INV-/i, "") ?? "";
  const filters = [
    eq(saleOrder.status, "completed"),
    ...(priceTier ? [eq(saleOrder.pricingTier, priceTier)] : []),
    ...(paymentMethod ? [eq(saleOrder.paymentMethod, paymentMethod)] : []),
    ...(requestedCustomerId
      ? [eq(saleOrder.customerId, requestedCustomerId)]
      : []),
    ...(requestedCashierId
      ? [eq(saleOrder.createdBy, requestedCashierId)]
      : []),
    ...(from ? [gte(saleOrder.createdAt, from)] : []),
    ...(until ? [lt(saleOrder.createdAt, until)] : []),
    ...(search
      ? [
          or(
            like(customer.name, `%${search}%`),
            like(customer.phone, `%${search}%`),
            like(saleOrder.invoiceNumber, `%${invoiceSearch}%`),
            like(saleOrder.id, `%${search}%`),
          )!,
        ]
      : []),
    ...(!canViewAllCashiers ? [eq(saleOrder.createdBy, session.user.id)] : []),
  ];
  const where = and(...filters);

  const [rows, [resultCount]] = await Promise.all([
    db
    .select({
      id: saleOrder.id,
      invoiceNumber: saleOrder.invoiceNumber,
      cashierId: cashierUser.id,
      cashierName: cashierUser.name,
      createdAt: saleOrder.createdAt,
      total: saleOrder.total,
      items: saleOrder.items,
      paymentMethod: saleOrder.paymentMethod,
      pricingTier: saleOrder.pricingTier,
      amountPaid: saleOrder.amountPaid,
      customerId: saleOrder.customerId,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerEmail: customer.email,
      customerAddress: customer.address,
    })
    .from(saleOrder)
    .leftJoin(customer, eq(saleOrder.customerId, customer.id))
    .innerJoin(cashierUser, eq(saleOrder.createdBy, cashierUser.id))
    .where(where)
    .orderBy(desc(saleOrder.createdAt))
    .limit(pageSize)
    .offset((requestedPage - 1) * pageSize),
    db
      .select({ value: count() })
      .from(saleOrder)
      .leftJoin(customer, eq(saleOrder.customerId, customer.id))
      .where(where),
  ]);

  return Response.json({
    page: requestedPage,
    pageSize,
    totalCount: resultCount.value,
    sales: rows.map((row) => ({
      id: row.id,
      invoiceNumber:
        row.invoiceNumber ?? `INV-${row.id.slice(-8).toUpperCase()}`,
      createdAt: row.createdAt.toISOString(),
      cashier: {
        id: row.cashierId,
        name: row.cashierName,
      },
      customer: row.customerId
        ? {
            id: row.customerId,
            name: row.customerName ?? "",
            phone: row.customerPhone ?? "",
            email: row.customerEmail,
            address: row.customerAddress,
          }
        : null,
      items: parseStoredItems(row.items),
      pricingTier: row.pricingTier,
      paymentMethod: row.paymentMethod ?? "cash",
      total: row.total,
      amountPaid: row.amountPaid,
      credit: Math.max(0, row.total - row.amountPaid),
      customerName: row.customerName ?? "Walk-in customer",
    })),
  });
}

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json(
      { error: "Sign in to complete a sale." },
      { status: 401 },
    );
  }

  const body = await readJsonBody(request);
  if (!body.valid) {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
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
    return Response.json(
      { error: "Choose a payment method." },
      { status: 400 },
    );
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

  const amountPaid =
    includePreviousCredit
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

  if (parsed.data.customerId) {
    const [ownedCustomer] = await db
      .select({ id: customer.id })
      .from(customer)
      .where(eq(customer.id, parsed.data.customerId))
      .limit(1);
    if (!ownedCustomer) {
      return Response.json(
        { error: "Selected customer was not found." },
        { status: 404 },
      );
    }
  }

  const now = new Date();
  const id = randomUUID();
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

    tx.insert(saleOrder)
      .values({
        id,
        createdBy: session.user.id,
        customerId: parsed.data.customerId,
        status: "completed",
        items: JSON.stringify(parsed.data.items),
        total: parsed.total,
        paymentMethod,
        pricingTier: parsed.data.pricingTier,
        amountPaid: saleAmountPaid,
        invoiceNumber,
        createdAt: now,
        updatedAt: now,
        completedAt: now,
      })
      .run();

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

  return Response.json(
    {
      id,
      invoiceNumber,
      createdAt: now.toISOString(),
      customer: saleCustomer ?? null,
      items: parsed.data.items,
      cashier: {
        id: session.user.id,
        name: session.user.name ?? "Cashier",
      },
      pricingTier: parsed.data.pricingTier,
      paymentMethod,
      total: parsed.total,
      amountPaid: saleAmountPaid,
      credit: Math.max(0, parsed.total - saleAmountPaid),
    },
    { status: 201 },
  );
}
