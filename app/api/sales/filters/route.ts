import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customer, saleOrder, user } from "@/db/schema";
import { getApiSession } from "@/lib/api-session";

export async function GET() {
  const session = await getApiSession();
  if (!session) {
    return Response.json(
      { error: "Sign in to view sales filters." },
      { status: 401 },
    );
  }

  const canFilterCashier =
    session.user.appRole === "admin" || session.user.appRole === "manager";

  const customers = await db
    .selectDistinct({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
    })
    .from(customer)
    .innerJoin(saleOrder, eq(saleOrder.customerId, customer.id))
    .where(
      and(
        eq(saleOrder.status, "completed"),
        ...(canFilterCashier ? [] : [eq(saleOrder.createdBy, session.user.id)]),
      ),
    )
    .orderBy(asc(customer.name));

  const cashiers = canFilterCashier
    ? await db
        .selectDistinct({ id: user.id, name: user.name })
        .from(user)
        .innerJoin(saleOrder, eq(saleOrder.createdBy, user.id))
        .where(eq(saleOrder.status, "completed"))
        .orderBy(asc(user.name))
    : [];

  return Response.json({ customers, cashiers, canFilterCashier });
}
