import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { brands, categories, products, subCategories } from "@/db/schema";
import { getApiSession } from "@/lib/api-session";
import { toCatalogProduct } from "@/lib/catalog";

export async function GET() {
  const session = await getApiSession();
  if (!session) {
    return Response.json({ error: "Sign in to view the product catalog." }, { status: 401 });
  }

  const [categoryRows, productRows] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
        iconPath: categories.iconPath,
      })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.name)),
    db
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
      .where(
        and(
          eq(products.isActive, true),
          eq(brands.isActive, true),
          eq(categories.isActive, true),
        ),
      )
      .orderBy(asc(products.name)),
  ]);
  return Response.json({
    categories: categoryRows,
    products: productRows.map((row) =>
      toCatalogProduct({
        ...row.product,
        brandName: row.brandName,
        categoryName: row.categoryName,
        subCategoryName: row.subCategoryName,
      }),
    ),
  });
}
