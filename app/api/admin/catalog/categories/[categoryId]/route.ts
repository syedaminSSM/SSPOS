import { and, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import {
  isRecord,
  parseImagePath,
  parseName,
  requireCatalogAdmin,
} from "@/lib/catalog-api";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ categoryId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const { categoryId } = await context.params;
  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value)) {
    return Response.json({ error: "Valid category details are required." }, { status: 400 });
  }
  const name = parseName(body.value.name, "Category name");
  if ("error" in name) return Response.json(name, { status: 400 });
  const hasIconPath = Object.hasOwn(body.value, "iconPath");
  const iconPath = hasIconPath
    ? parseImagePath(body.value.iconPath, "Category icon")
    : null;
  if (iconPath && "error" in iconPath) {
    return Response.json(iconPath, { status: 400 });
  }
  if (
    iconPath &&
    iconPath.value &&
    !iconPath.value.toLowerCase().endsWith(".png")
  ) {
    return Response.json({ error: "Upload a PNG category icon." }, { status: 400 });
  }
  if (
    body.value.isActive !== undefined &&
    typeof body.value.isActive !== "boolean"
  ) {
    return Response.json({ error: "Category status must be active or inactive." }, { status: 400 });
  }

  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(sql`lower(${categories.name})`, name.value.toLocaleLowerCase()),
        sql`${categories.id} <> ${categoryId}`,
      ),
    )
    .limit(1);
  if (existing) {
    return Response.json({ error: "A category with this name already exists." }, { status: 409 });
  }

  const [category] = await db
    .update(categories)
    .set({
      name: name.value,
      ...(iconPath ? { iconPath: iconPath.value } : {}),
      ...(typeof body.value.isActive === "boolean"
        ? { isActive: body.value.isActive }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(categories.id, categoryId))
    .returning();
  if (!category) {
    return Response.json({ error: "Category was not found." }, { status: 404 });
  }
  return Response.json({
    ...category,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ categoryId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const { categoryId } = await context.params;
  const result = db.transaction((tx) => {
    const [category] = tx
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1)
      .all();
    if (!category) return { error: "Category was not found.", status: 404 as const };

    const [usage] = tx
      .select({ total: count() })
      .from(products)
      .where(eq(products.categoryId, categoryId))
      .all();
    if (usage.total > 0) {
      return {
        error: "Move or delete this category's products before deleting it.",
        status: 409 as const,
      };
    }

    tx.delete(categories).where(eq(categories.id, categoryId)).run();
    return { success: true };
  });
  if ("error" in result) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json({ success: true });
}
