import { count, like, or } from "drizzle-orm";
import { db } from "@/db";
import { customer } from "@/db/schema";
import { getApiSession } from "@/lib/api-session";

const pageSize = 50;

export async function GET(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json(
      { error: "Sign in to view customers." },
      { status: 401 },
    );
  }

  const searchParams = new URL(request.url).searchParams;
  const requestedPage = Number(searchParams.get("page") ?? "1");
  const query = searchParams.get("q")?.trim().slice(0, 100) ?? "";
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

  const where = query
    ? or(
        like(customer.name, `%${query}%`),
        like(customer.phone, `%${query.replace(/\D/g, "") || query}%`),
      )
    : undefined;
  const [customers, [resultCount]] = await Promise.all([
    db
      .select({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        createdAt: customer.createdAt,
      })
      .from(customer)
      .where(where)
      .orderBy(customer.name)
      .limit(pageSize)
      .offset((requestedPage - 1) * pageSize),
    db.select({ value: count() }).from(customer).where(where),
  ]);

  return Response.json({
    customers: customers.map((record) => ({
      ...record,
      createdAt: record.createdAt.toISOString(),
    })),
    page: requestedPage,
    pageSize,
    totalCount: resultCount.value,
  });
}
