import { asc, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { brands } from "@/db/schema";
import { readJsonBody } from "@/lib/api-json";
import {
  isRecord,
  parseImagePath,
  parseName,
  parseOptionalText,
  requireCatalogAdmin,
} from "@/lib/catalog-api";

export async function GET() {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const rows = await db.select().from(brands).orderBy(asc(brands.name));
  return Response.json({
    brands: rows.map((brand) => ({
      ...brand,
      createdAt: brand.createdAt.toISOString(),
      updatedAt: brand.updatedAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const body = await readJsonBody(request);
  if (!body.valid || !isRecord(body.value)) {
    return Response.json({ error: "Valid brand details are required." }, { status: 400 });
  }
  const name = parseName(body.value.name, "Brand name");
  if ("error" in name) return Response.json(name, { status: 400 });
  const imagePath = parseImagePath(body.value.imagePath, "Brand image");
  if ("error" in imagePath) return Response.json(imagePath, { status: 400 });
  if (!imagePath.value) {
    return Response.json({ error: "Upload an image for this brand." }, { status: 400 });
  }
  const description = parseOptionalText(body.value.description, "Description", 1000);
  if ("error" in description) return Response.json(description, { status: 400 });

  const [existing] = await db
    .select({ id: brands.id })
    .from(brands)
    .where(eq(sql`lower(${brands.name})`, name.value.toLocaleLowerCase()))
    .limit(1);
  if (existing) {
    return Response.json({ error: "A brand with this name already exists." }, { status: 409 });
  }

  const now = new Date();
  const [brand] = await db
    .insert(brands)
    .values({
      id: randomUUID(),
      name: name.value,
      imagePath: imagePath.value,
      description: description.value,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return Response.json(
    {
      ...brand,
      createdAt: brand.createdAt.toISOString(),
      updatedAt: brand.updatedAt.toISOString(),
    },
    { status: 201 },
  );
}
