import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, products, subCategories } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { requireCatalogAdmin } from "@/lib/catalog-api";
import { parseCatalogProductInput } from "@/lib/catalog-validation";

async function validateReferences(input: {
  brandId: string;
  categoryId: string;
  subCategoryId: string | null;
}) {
  const [brand] = await db
    .select({ id: brands.id })
    .from(brands)
    .where(and(eq(brands.id, input.brandId), eq(brands.isActive, true)))
    .limit(1);
  if (!brand) return "Choose an active brand.";

  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, input.categoryId), eq(categories.isActive, true)))
    .limit(1);
  if (!category) return "Choose an active category.";

  if (input.subCategoryId) {
    const [subCategory] = await db
      .select({ id: subCategories.id })
      .from(subCategories)
      .where(
        and(
          eq(subCategories.id, input.subCategoryId),
          eq(subCategories.categoryId, input.categoryId),
          eq(subCategories.isActive, true),
        ),
      )
      .limit(1);
    if (!subCategory) {
      return "Choose an active sub-category belonging to the selected category.";
    }
  }
  return null;
}

async function validateUniqueCodes(
  input: { sku: string | null; barcode: string | null },
  productId: string,
) {
  for (const [field, value] of [
    ["SKU", input.sku],
    ["Barcode", input.barcode],
  ] as const) {
    if (!value) continue;
    const column = field === "SKU" ? products.sku : products.barcode;
    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(
        and(
          eq(sql`lower(${column})`, value.toLocaleLowerCase()),
          sql`${products.id} <> ${productId}`,
        ),
      )
      .limit(1);
    if (existing) return `A product with this ${field.toLocaleLowerCase()} already exists.`;
  }
  return null;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ productId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const { productId } = await context.params;
  const body = await readJsonBody(request);
  const parsed = body.valid ? parseCatalogProductInput(body.value) : null;
  if (!parsed || !parsed.success) {
    return Response.json(
      { error: parsed?.error ?? "Valid product details are required." },
      { status: 400 },
    );
  }
  const referenceError = await validateReferences(parsed.data);
  if (referenceError) return Response.json({ error: referenceError }, { status: 400 });
  const codeError = await validateUniqueCodes(parsed.data, productId);
  if (codeError) return Response.json({ error: codeError }, { status: 409 });

  const [product] = await db
    .update(products)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(products.id, productId))
    .returning({ id: products.id });
  if (!product) {
    return Response.json({ error: "Product was not found." }, { status: 404 });
  }
  return Response.json({ id: product.id });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ productId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const { productId } = await context.params;
  const [product] = await db
    .update(products)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(products.id, productId))
    .returning({ id: products.id });
  if (!product) {
    return Response.json({ error: "Product was not found." }, { status: 404 });
  }
  return Response.json({ success: true });
}
