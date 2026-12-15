import { and, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, subCategories } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { isRecord, parseName, requireCatalogAdmin } from "@/lib/catalog-api";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ subCategoryId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const { subCategoryId } = await context.params;
  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value)) {
    return Response.json({ error: "Valid sub-category details are required." }, { status: 400 });
  }
  const name = parseName(body.value.name, "Sub-category name");
  if ("error" in name) return Response.json(name, { status: 400 });

  const [current] = await db
    .select({ id: subCategories.id, categoryId: subCategories.categoryId })
    .from(subCategories)
    .where(eq(subCategories.id, subCategoryId))
    .limit(1);
  if (!current) {
    return Response.json({ error: "Sub-category was not found." }, { status: 404 });
  }
  const [existing] = await db
    .select({ id: subCategories.id })
    .from(subCategories)
    .where(
      and(
        eq(subCategories.categoryId, current.categoryId),
        eq(sql`lower(${subCategories.name})`, name.value.toLocaleLowerCase()),
        sql`${subCategories.id} <> ${subCategoryId}`,
      ),
    )
    .limit(1);
  if (existing) {
    return Response.json(
      { error: "A sub-category with this name already exists in this category." },
      { status: 409 },
    );
  }

  const [subCategory] = await db
    .update(subCategories)
    .set({ name: name.value, updatedAt: new Date() })
    .where(eq(subCategories.id, subCategoryId))
    .returning();
  return Response.json({
    ...subCategory,
    createdAt: subCategory.createdAt.toISOString(),
    updatedAt: subCategory.updatedAt.toISOString(),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ subCategoryId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const { subCategoryId } = await context.params;
  const [usage] = await db
    .select({ total: count() })
    .from(products)
    .where(eq(products.subCategoryId, subCategoryId))
    .limit(1);
  if ((usage?.total ?? 0) > 0) {
    return Response.json(
      { error: "Move or delete this sub-category's products before deleting it." },
      { status: 409 },
    );
  }
  const result = await db
    .delete(subCategories)
    .where(eq(subCategories.id, subCategoryId))
    .returning({ id: subCategories.id });
  if (result.length === 0) {
    return Response.json({ error: "Sub-category was not found." }, { status: 404 });
  }
  return Response.json({ success: true });
}
