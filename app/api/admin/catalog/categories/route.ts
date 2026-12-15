import { asc, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { categories, subCategories } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import {
  isRecord,
  parseImagePath,
  parseName,
  requireCatalogAdmin,
} from "@/lib/catalog-api";

export async function GET() {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const [categoryRows, subCategoryRows] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.name)),
    db.select().from(subCategories).orderBy(asc(subCategories.name)),
  ]);
  const subCategoriesByParent = new Map<string, typeof subCategoryRows>();
  for (const subCategory of subCategoryRows) {
    const siblings = subCategoriesByParent.get(subCategory.categoryId) ?? [];
    siblings.push(subCategory);
    subCategoriesByParent.set(subCategory.categoryId, siblings);
  }

  return Response.json({
    categories: categoryRows.map((category) => ({
      ...category,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
      subCategories: (subCategoriesByParent.get(category.id) ?? []).map(
        (subCategory) => ({
          ...subCategory,
          createdAt: subCategory.createdAt.toISOString(),
          updatedAt: subCategory.updatedAt.toISOString(),
        }),
      ),
    })),
  });
}

export async function POST(request: Request) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value)) {
    return Response.json({ error: "Valid category details are required." }, { status: 400 });
  }
  const name = parseName(body.value.name, "Category name");
  if ("error" in name) return Response.json(name, { status: 400 });
  const iconPath = parseImagePath(body.value.iconPath, "Category icon");
  if ("error" in iconPath) return Response.json(iconPath, { status: 400 });
  if (!iconPath.value || !iconPath.value.toLowerCase().endsWith(".png")) {
    return Response.json(
      { error: "Upload a PNG category icon." },
      { status: 400 },
    );
  }

  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(sql`lower(${categories.name})`, name.value.toLocaleLowerCase()))
    .limit(1);
  if (existing) {
    return Response.json({ error: "A category with this name already exists." }, { status: 409 });
  }

  const now = new Date();
  const [category] = await db
    .insert(categories)
    .values({
      id: randomUUID(),
      name: name.value,
      iconPath: iconPath.value,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return Response.json(
    {
      ...category,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
      subCategories: [],
    },
    { status: 201 },
  );
}
