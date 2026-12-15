import { and, count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { brands, products } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import {
  isRecord,
  parseImagePath,
  parseName,
  parseOptionalText,
  requireCatalogAdmin,
} from "@/lib/catalog-api";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ brandId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const { brandId } = await context.params;
  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value)) {
    return Response.json({ error: "Valid brand details are required." }, { status: 400 });
  }
  const name = parseName(body.value.name, "Brand name");
  if ("error" in name) return Response.json(name, { status: 400 });
  const hasImagePath = Object.hasOwn(body.value, "imagePath");
  const imagePath = hasImagePath
    ? parseImagePath(body.value.imagePath, "Brand image")
    : null;
  if (imagePath && "error" in imagePath) {
    return Response.json(imagePath, { status: 400 });
  }
  const description = parseOptionalText(body.value.description, "Description", 1000);
  if ("error" in description) return Response.json(description, { status: 400 });
  if (body.value.isActive !== undefined && typeof body.value.isActive !== "boolean") {
    return Response.json({ error: "Brand status must be active or inactive." }, { status: 400 });
  }

  const [existing] = await db
    .select({ id: brands.id })
    .from(brands)
    .where(
      and(
        eq(sql`lower(${brands.name})`, name.value.toLocaleLowerCase()),
        sql`${brands.id} <> ${brandId}`,
      ),
    )
    .limit(1);
  if (existing) {
    return Response.json({ error: "A brand with this name already exists." }, { status: 409 });
  }

  const [brand] = await db
    .update(brands)
    .set({
      name: name.value,
      ...(imagePath ? { imagePath: imagePath.value } : {}),
      description: description.value,
      ...(typeof body.value.isActive === "boolean"
        ? { isActive: body.value.isActive }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(brands.id, brandId))
    .returning();
  if (!brand) return Response.json({ error: "Brand was not found." }, { status: 404 });
  return Response.json({
    ...brand,
    createdAt: brand.createdAt.toISOString(),
    updatedAt: brand.updatedAt.toISOString(),
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ brandId: string }> },
) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const { brandId } = await context.params;
  const [usage] = await db
    .select({ total: count() })
    .from(products)
    .where(eq(products.brandId, brandId));
  if ((usage?.total ?? 0) > 0) {
    return Response.json(
      { error: "Move or delete this brand's products before deleting it." },
      { status: 409 },
    );
  }
  const result = await db
    .delete(brands)
    .where(eq(brands.id, brandId))
    .returning({ id: brands.id });
  if (result.length === 0) {
    return Response.json({ error: "Brand was not found." }, { status: 404 });
  }
  return Response.json({ success: true });
}
