import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { customer, customerCreditPayment, saleOrder } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { getApiSession } from "@/lib/api-session";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseCustomerInput(value: unknown) {
  if (!isRecord(value)) return { error: "Customer details are required." };
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const phoneInput = typeof value.phone === "string" ? value.phone.trim() : "";
  const phone = phoneInput.replace(/\D/g, "");
  const email = typeof value.email === "string" ? value.email.trim() : "";
  const address = typeof value.address === "string" ? value.address.trim() : "";

  if (name.length < 2 || name.length > 100) {
    return { error: "Name must be between 2 and 100 characters." };
  }
  if (phone.length < 7 || phone.length > 15) {
    return { error: "Enter a valid phone number with 7 to 15 digits." };
  }
  if (email.length > 200 || address.length > 500) {
    return { error: "Customer details are too long." };
  }
  return {
    data: {
      name,
      phone,
      email: email || null,
      address: address || null,
    },
  };
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/customers/[customerId]">,
) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to edit customers." }, { status: 401 });
  }

  const body = await readJsonBody(request);
  if (!body.valid) {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = parseCustomerInput(body.value);
  if ("error" in parsed) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const { customerId } = await context.params;
  const [existingCustomer] = await db
    .select({ id: customer.id })
    .from(customer)
    .where(eq(customer.id, customerId))
    .limit(1);
  if (!existingCustomer) {
    return Response.json({ error: "Customer was not found." }, { status: 404 });
  }

  const [duplicate] = await db
    .select({ id: customer.id })
    .from(customer)
    .where(
      and(eq(customer.phone, parsed.data.phone), ne(customer.id, customerId)),
    )
    .limit(1);
  if (duplicate) {
    return Response.json(
      { error: "A customer with this phone number already exists." },
      { status: 409 },
    );
  }

  const [updated] = await db
    .update(customer)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(customer.id, customerId))
    .returning({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
    });

  if (!updated) {
    return Response.json({ error: "Customer could not be updated." }, { status: 500 });
  }
  return Response.json({ customer: updated });
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/customers/[customerId]">,
) {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to delete customers." }, { status: 401 });
  }

  const { customerId } = await context.params;
  const [existingCustomer] = await db
    .select({ id: customer.id })
    .from(customer)
    .where(eq(customer.id, customerId))
    .limit(1);
  if (!existingCustomer) {
    return Response.json({ error: "Customer was not found." }, { status: 404 });
  }

  const deletion = db.transaction((tx) => {
    const [linkedSale] = tx
      .select({ id: saleOrder.id })
      .from(saleOrder)
      .where(eq(saleOrder.customerId, customerId))
      .limit(1)
      .all();
    const [linkedPayment] = tx
      .select({ id: customerCreditPayment.id })
      .from(customerCreditPayment)
      .where(eq(customerCreditPayment.customerId, customerId))
      .limit(1)
      .all();
    if (linkedSale || linkedPayment) return false;
    tx.delete(customer).where(eq(customer.id, customerId)).run();
    return true;
  });
  if (!deletion) {
    return Response.json(
      {
        error:
          "This customer has sales, drafts, or credit payments in their history and cannot be deleted.",
      },
      { status: 409 },
    );
  }

  return Response.json({ deleted: true, id: customerId });
}
