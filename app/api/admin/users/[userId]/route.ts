import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { isRecord, requireCatalogAdmin } from "@/lib/catalog-api";
import { isAppRole } from "@/lib/roles";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value) || !isAppRole(body.value.appRole)) {
    return Response.json({ error: "Choose a valid user role." }, { status: 400 });
  }

  const { userId } = await context.params;
  const nextRole = body.value.appRole;
  const result = db.transaction((transaction) => {
    const [target] = transaction
      .select({ id: user.id, appRole: user.appRole })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1)
      .all();

    if (!target) return { status: "not-found" as const };

    if (target.appRole === "admin" && nextRole !== "admin") {
      const admins = transaction
        .select({ id: user.id })
        .from(user)
        .where(eq(user.appRole, "admin"))
        .all();
      if (admins.length <= 1) return { status: "last-admin" as const };
    }

    transaction
      .update(user)
      .set({ appRole: nextRole, updatedAt: new Date() })
      .where(eq(user.id, userId))
      .run();
    return { status: "updated" as const };
  });

  if (result.status === "not-found") {
    return Response.json({ error: "User was not found." }, { status: 404 });
  }
  if (result.status === "last-admin") {
    return Response.json(
      { error: "The last administrator cannot be demoted." },
      { status: 409 },
    );
  }
  return Response.json({ success: true });
}