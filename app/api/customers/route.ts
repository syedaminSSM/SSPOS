import { eq, like, or } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { customer } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { getApiSession } from "@/lib/api-session";

export async function GET(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to search customers." }, { status: 401 });
  }

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) return Response.json({ customers: [] });

  const results = await db
    .select({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
    })
    .from(customer)
    .where(
      or(
        like(customer.name, `%${query}%`),
        like(customer.phone, `%${query.replace(/\D/g, "") || query}%`),
      ),
    )
    .limit(8);

  return Response.json({ customers: results });
}

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to add a customer." }, { status: 401 });
  }

  const body = await readJsonBody(request);
  if (!body.valid) {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const payload = body.value;
  if (typeof payload !== "object" || payload === null) {
    return Response.json({ error: "Customer details are required." }, { status: 400 });
  }

  const customerInput = payload as Record<string, unknown>;
  const name =
    typeof customerInput.name === "string" ? customerInput.name.trim() : "";
  const phoneInput =
    typeof customerInput.phone === "string" ? customerInput.phone.trim() : "";
  const phone = phoneInput.replace(/\D/g, "");
  const email =
    typeof customerInput.email === "string" ? customerInput.email.trim() : "";
  const address =
    typeof customerInput.address === "string"
      ? customerInput.address.trim()
      : "";

  if (name.length < 2 || name.length > 100) {
    return Response.json(
      { error: "Name must be between 2 and 100 characters." },
      { status: 400 },
    );
  }
  if (phone.length < 7 || phone.length > 15) {
    return Response.json(
      { error: "Enter a valid phone number with 7 to 15 digits." },
      { status: 400 },
    );
  }
  if (email.length > 200 || address.length > 500) {
    return Response.json({ error: "Customer details are too long." }, { status: 400 });
  }

  const existing = await db
    .select({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
    })
    .from(customer)
    .where(eq(customer.phone, phone))
    .limit(1);

  if (existing[0]) {
    return Response.json(
      { error: "A customer with this phone number already exists.", customer: existing[0] },
      { status: 409 },
    );
  }

  const now = new Date();
  const [created] = await db
    .insert(customer)
    .values({
      id: randomUUID(),
      createdBy: session.user.id,
      name,
      phone,
      email: email || null,
      address: address || null,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: customer.phone })
    .returning({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
    });

  if (!created) {
    const [duplicate] = await db
      .select({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
      })
      .from(customer)
      .where(eq(customer.phone, phone))
      .limit(1);
    return Response.json(
      {
        error: "A customer with this phone number already exists.",
        ...(duplicate ? { customer: duplicate } : {}),
      },
      { status: 409 },
    );
  }

  return Response.json({ customer: created }, { status: 201 });
}
