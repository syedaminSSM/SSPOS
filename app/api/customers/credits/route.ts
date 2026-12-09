import { eq } from "drizzle-orm";
import { db } from "@/db";
import { customer, customerCreditPayment, saleOrder } from "@/db/schema";
import { getApiSession } from "@/lib/api-session";

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export async function GET() {
  const session = await getApiSession();
  if (!session) {
    return Response.json(
      { error: "Sign in to view customer credit." },
      { status: 401 },
    );
  }

  const [customers, sales, payments] = await Promise.all([
    db
      .select({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address,
      })
      .from(customer),
    db
      .select({
        customerId: saleOrder.customerId,
        total: saleOrder.total,
        amountPaid: saleOrder.amountPaid,
      })
      .from(saleOrder)
      .where(eq(saleOrder.status, "completed")),
    db
      .select({
        customerId: customerCreditPayment.customerId,
        amount: customerCreditPayment.amount,
      })
      .from(customerCreditPayment),
  ]);

  const creditByCustomer = new Map<string, number>();
  const settledByCustomer = new Map<string, number>();
  for (const sale of sales) {
    if (!sale.customerId) continue;
    creditByCustomer.set(
      sale.customerId,
      (creditByCustomer.get(sale.customerId) ?? 0) +
        Math.max(0, sale.total - sale.amountPaid),
    );
  }
  for (const payment of payments) {
    settledByCustomer.set(
      payment.customerId,
      (settledByCustomer.get(payment.customerId) ?? 0) + payment.amount,
    );
  }

  const accounts = customers
    .map((record) => ({
      ...record,
      balance: roundMoney(
        Math.max(
          0,
          (creditByCustomer.get(record.id) ?? 0) -
            (settledByCustomer.get(record.id) ?? 0),
        ),
      ),
    }))
    .sort(
      (first, second) =>
        second.balance - first.balance ||
        first.name.localeCompare(second.name),
    );

  return Response.json({
    summary: {
      customerCount: customers.length,
      customersWithCredit: accounts.filter((account) => account.balance > 0).length,
      outstandingBalance: roundMoney(
        accounts.reduce((sum, account) => sum + account.balance, 0),
      ),
    },
    customers: accounts,
  });
}
