
import {
  sqliteTable,
  text,
  integer,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    iconPath: text("icon_path").notNull(),

    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),

    createdAt: integer("created_at")
      .notNull(),

    updatedAt: integer("updated_at")
      .notNull(),
  },
  (table) => [
    uniqueIndex("categories_name_uq").on(table.name),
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

    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("sub_categories_category_idx").on(table.categoryId),
    uniqueIndex("sub_categories_category_name_uq").on(
      table.categoryId,
      table.name,
    ),
  ],
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),

    // Basic details
    name: text("name").notNull(),
    hindiName: text("hindi_name"),
    brand: text("brand"),

    // Database relationships
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),

    subCategoryId: text("sub_category_id")
      .references(() => subCategories.id, { onDelete: "set null" }),

    // Image paths, not image binary data
    image1Path: text("image1_path"),
    image2Path: text("image2_path"),

    // Packaging
    unit: text("unit").notNull(),
    unitPricePaise: integer("unit_price_paise"),

    packType: text("pack_type"),
    bulkPackType: text("bulk_pack_type"),
    bulkPackSize: integer("bulk_pack_size"),

    // All monetary values are stored in paise
    retailPricePaise: integer("retail_price_paise").notNull(),
    wholesalePricePaise: integer("wholesale_price_paise").notNull(),
    deliveryWholesalePricePaise: integer(
      "delivery_wholesale_price_paise",
    ).notNull(),
    mrpPaise: integer("mrp_paise").notNull(),

    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),

    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("products_category_idx").on(table.categoryId),
    index("products_sub_category_idx").on(table.subCategoryId),
    index("products_name_idx").on(table.name),
    index("products_active_idx").on(table.isActive),
  ],
);
