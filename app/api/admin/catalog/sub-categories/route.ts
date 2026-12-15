import { and, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { categories, subCategories } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import { isRecord, parseName, requireCatalogAdmin } from "@/lib/catalog-api";

export async function POST(request: Request) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value)) {
    return Response.json({ error: "Valid sub-category details are required." }, { status: 400 });
  }
  const categoryId = body.value.categoryId;
  if (typeof categoryId !== "string" || categoryId.length > 100) {
    return Response.json({ error: "Choose a valid parent category." }, { status: 400 });
  }
  const name = parseName(body.value.name, "Sub-category name");
  if ("error" in name) return Response.json(name, { status: 400 });

  const [parent] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.isActive, true)))
    .limit(1);
  if (!parent) {
    return Response.json({ error: "Active parent category was not found." }, { status: 404 });
  }
  const [existing] = await db
    .select({ id: subCategories.id })
    .from(subCategories)
    .where(
      and(
        eq(subCategories.categoryId, categoryId),
        eq(sql`lower(${subCategories.name})`, name.value.toLocaleLowerCase()),
      ),
    )
    .limit(1);
  if (existing) {
    return Response.json(
      { error: "A sub-category with this name already exists in this category." },
      { status: 409 },
    );
  }

  const now = new Date();
  const [subCategory] = await db
    .insert(subCategories)
    .values({
      id: randomUUID(),
      categoryId,
      name: name.value,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return Response.json(
    {
      ...subCategory,
      createdAt: subCategory.createdAt.toISOString(),
      updatedAt: subCategory.updatedAt.toISOString(),
    },
    { status: 201 },
  );
}
