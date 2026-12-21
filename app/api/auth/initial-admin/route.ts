import { eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { isRecord } from "@/lib/catalog-api";

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (
    !body.valid ||
    !isRecord(body.value) ||
    typeof body.value.name !== "string" ||
    typeof body.value.email !== "string" ||
    typeof body.value.password !== "string"
  ) {
    return Response.json(
      { error: "Enter your name, email, and password." },
      { status: 400 },
    );
  }

  const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD;
  const email = body.value.email.trim().toLowerCase();
  const password = body.value.password;
  if (!initialAdminEmail || !initialAdminPassword) {
    return Response.json(
      { error: "Initial admin credentials are not configured for this deployment." },
      { status: 503 },
    );
  }
  if (email !== initialAdminEmail || password !== initialAdminPassword) {
    return Response.json(
      { error: "The email or password does not match the initial admin setup." },
      { status: 401 },
    );
  }

  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${initialAdminEmail}`)
    .limit(1);

  if (existingUser) {
    try {
      const signedIn = await auth.api.signInEmail({
        body: { email: initialAdminEmail, password },
        headers: request.headers,
      });
      if (signedIn.user.id !== existingUser.id) {
        return Response.json({ error: "Admin account verification failed." }, { status: 401 });
      }
    } catch {
      return Response.json({ error: "Admin account verification failed." }, { status: 401 });
    }

    await db
      .update(user)
      .set({ appRole: "admin", updatedAt: new Date() })
      .where(eq(user.id, existingUser.id));
    return Response.json({ success: true, promoted: true });
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: body.value.name.trim(),
        email: initialAdminEmail,
        password,
        appRole: "admin",
      },
      headers: request.headers,
    });
  } catch {
    return Response.json(
      { error: "Unable to create the initial admin account." },
      { status: 409 },
    );
  }

  return Response.json({ success: true, promoted: false }, { status: 201 });
}