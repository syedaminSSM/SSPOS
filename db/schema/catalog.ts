import { sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    iconPath: text("icon_path"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("categories_name_uq").on(table.name),
    index("categories_active_name_idx").on(table.isActive, table.name),
  ],
);

export const subCategories = sqliteTable(
  "sub_categories",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("sub_categories_category_active_idx").on(
      table.categoryId,
      table.isActive,
    ),
    uniqueIndex("sub_categories_category_name_uq").on(
      table.categoryId,
      table.name,
    ),
    uniqueIndex("sub_categories_category_id_uq").on(
      table.categoryId,
      table.id,
    ),
  ],
);

export const brands = sqliteTable(
  "brands",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    imagePath: text("image_path"),
    description: text("description"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("brands_name_uq").on(table.name),
    index("brands_active_name_idx").on(table.isActive, table.name),
  ],
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    sku: text("sku"),
    barcode: text("barcode"),
    name: text("name").notNull(),
    hindiName: text("hindi_name"),
    description: text("description"),
    brandId: text("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "restrict" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    subCategoryId: text("sub_category_id"),
    image1Path: text("image1_path"),
    image2Path: text("image2_path"),
    unit: text("unit").notNull(),
    unitPricePaise: integer("unit_price_paise"),
    packType: text("pack_type"),
    bulkPackType: text("bulk_pack_type"),
    bulkPackSize: integer("bulk_pack_size").notNull().default(1),
    retailPricePaise: integer("retail_price_paise").notNull(),
    wholesalePricePaise: integer("wholesale_price_paise").notNull(),
    deliveryWholesalePricePaise: integer(
      "delivery_wholesale_price_paise",
    ).notNull(),
    mrpPaise: integer("mrp_paise").notNull(),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("products_sku_uq").on(table.sku),
    uniqueIndex("products_barcode_uq").on(table.barcode),
    index("products_category_active_name_idx").on(
      table.categoryId,
      table.isActive,
      table.name,
    ),
    index("products_sub_category_idx").on(table.subCategoryId),
    index("products_brand_active_idx").on(table.brandId, table.isActive),
    check("products_prices_check", sql`
      ${table.unitPricePaise} IS NULL OR ${table.unitPricePaise} >= 0
    `),
    check("products_positive_prices_check", sql`
      ${table.retailPricePaise} >= 0 AND
      ${table.wholesalePricePaise} >= 0 AND
      ${table.deliveryWholesalePricePaise} >= 0 AND
      ${table.mrpPaise} >= 0 AND
      ${table.bulkPackSize} >= 1
    `),
    foreignKey({
      columns: [table.categoryId, table.subCategoryId],
      foreignColumns: [subCategories.categoryId, subCategories.id],
      name: "products_sub_category_same_parent_fk",
    }).onDelete("restrict"),
  ],
);
