import { and, asc, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { brands, categories, products, subCategories } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { requireCatalogAdmin } from "@/lib/catalog-api";
import { toCatalogProduct } from "@/lib/catalog";
import type { CatalogProductInput } from "@/lib/catalog-validation";
import { parseCatalogProductInput } from "@/lib/catalog-validation";

async function validateReferences(input: CatalogProductInput) {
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
  excludeProductId?: string,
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
          ...(excludeProductId
            ? [sql`${products.id} <> ${excludeProductId}`]
            : []),
        ),
      )
      .limit(1);
    if (existing) return `A product with this ${field.toLocaleLowerCase()} already exists.`;
  }
  return null;
}

function productDetails(row: {
  product: typeof products.$inferSelect;
  brandName: string;
  categoryName: string;
  subCategoryName: string | null;
}) {
  return {
    ...toCatalogProduct({
      ...row.product,
      brandName: row.brandName,
      categoryName: row.categoryName,
      subCategoryName: row.subCategoryName,
    }),
    description: row.product.description,
    createdAt: row.product.createdAt.toISOString(),
    updatedAt: row.product.updatedAt.toISOString(),
    isActive: row.product.isActive,
  };
}

export async function GET() {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const rows = await db
    .select({
      product: products,
      brandName: brands.name,
      categoryName: categories.name,
      subCategoryName: subCategories.name,
    })
    .from(products)
    .innerJoin(brands, eq(products.brandId, brands.id))
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(subCategories, eq(products.subCategoryId, subCategories.id))
    .orderBy(asc(products.name));
  return Response.json({ products: rows.map(productDetails) });
}

export async function POST(request: Request) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const body = await readJsonBody(request);
  const parsed = body.valid ? parseCatalogProductInput(body.value) : null;
  if (!parsed || !parsed.success) {
    return Response.json(
      { error: parsed?.error ?? "Valid product details are required." },
      { status: 400 },
    );
  }
  const referenceError = await validateReferences(parsed.data);
  if (referenceError) {
    return Response.json({ error: referenceError }, { status: 400 });
  }
  const codeError = await validateUniqueCodes(parsed.data);
  if (codeError) return Response.json({ error: codeError }, { status: 409 });

  const now = new Date();
  const [product] = await db
    .insert(products)
    .values({
      id: randomUUID(),
      ...parsed.data,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: products.id });
  return Response.json({ id: product.id }, { status: 201 });
}
