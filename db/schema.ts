import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { APP_ROLES } from "@/lib/roles";
export {
  brands,
  categories,
  products,
  subCategories,
} from "./schema/catalog";

export const testTable = sqliteTable("test", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
});

export const user = sqliteTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: integer("email_verified", { mode: "boolean" })
      .notNull()
      .default(false),
    image: text("image"),
    appRole: text("app_role", { enum: APP_ROLES }).notNull().default("cashier"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  () => [
    check(
      "user_app_role_check",
      sql.raw('"app_role" in (\'admin\', \'cashier\', \'manager\')'),
    ),
  ],
);

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", {
      mode: "timestamp_ms",
    }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", {
      mode: "timestamp_ms",
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("account_provider_account_unique").on(
      table.providerId,
      table.accountId,
    ),
    index("account_user_id_idx").on(table.userId),
  ],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const customer = sqliteTable(
  "customer",
  {
    id: text("id").primaryKey(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    address: text("address"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("customer_phone_unique").on(table.phone),
    index("customer_name_idx").on(table.name),
  ],
);

export const saleOrder = sqliteTable(
  "sale_order",
  {
    id: text("id").primaryKey(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    customerId: text("customer_id").references(() => customer.id, {
      onDelete: "set null",
    }),
    status: text("status", { enum: ["draft", "completed"] })
      .notNull()
      .default("draft"),
    items: text("items").notNull(),
    total: real("total").notNull().default(0),
    paymentMethod: text("payment_method", {
      enum: ["cash", "upi", "card", "credit"],
    }),
    pricingTier: text("pricing_tier", {
      enum: ["retail", "wholesale", "delivery-wholesale"],
    })
      .notNull()
      .default("retail"),
    amountPaid: real("amount_paid").notNull().default(0),
    invoiceNumber: text("invoice_number"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    index("sale_order_owner_status_idx").on(table.createdBy, table.status),
    index("sale_order_owner_pricing_tier_idx").on(
      table.createdBy,
      table.pricingTier,
    ),
    uniqueIndex("sale_order_invoice_number_unique").on(table.invoiceNumber),
    index("sale_order_customer_idx").on(table.customerId),
  ],
);

export const invoiceSequence = sqliteTable("invoice_sequence", {
  pricingTier: text("pricing_tier", {
    enum: ["retail", "wholesale", "delivery-wholesale"],
  }).primaryKey(),
  lastNumber: integer("last_number").notNull().default(100),
});

export const customerCreditPayment = sqliteTable(
  "customer_credit_payment",
  {
    id: text("id").primaryKey(),
    customerId: text("customer_id")
      .notNull()
      .references(() => customer.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    amount: real("amount").notNull(),
    paymentMethod: text("payment_method", {
      enum: ["cash", "upi", "card"],
    }).notNull(),
    note: text("note"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check("customer_credit_payment_amount_check", sql`${table.amount} > 0`),
    index("customer_credit_payment_customer_created_idx").on(
      table.customerId,
      table.createdAt,
    ),
  ],
);

export const saleReturn = sqliteTable(
  "sale_return",
  {
    id: text("id").primaryKey(),
    saleId: text("sale_id")
      .notNull()
      .references(() => saleOrder.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sourceItemIndex: integer("source_item_index").notNull(),
    sourceProductId: text("source_product_id").notNull(),
    quantity: integer("quantity").notNull(),
    returnType: text("return_type", {
      enum: ["same", "different", "cash"],
    }).notNull(),
    returnValue: real("return_value").notNull(),
    replacementProductId: text("replacement_product_id"),
    replacementQuantity: integer("replacement_quantity"),
    replacementOrderUnit: text("replacement_order_unit", {
      enum: ["pack", "bulk"],
    }),
    replacementValue: real("replacement_value").notNull().default(0),
    adjustmentType: text("adjustment_type", {
      enum: ["none", "refund", "collect"],
    })
      .notNull()
      .default("none"),
    adjustmentAmount: real("adjustment_amount").notNull().default(0),
    reason: text("reason", {
      enum: ["expired", "damaged", "wrong-item", "other"],
    }).notNull(),
    note: text("note"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    check(
      "sale_return_amounts_check",
      sql`${table.quantity} > 0 AND ${table.returnValue} >= 0 AND ${table.replacementValue} >= 0 AND ${table.adjustmentAmount} >= 0`,
    ),
    index("sale_return_sale_created_idx").on(
      table.saleId,
      table.sourceItemIndex,
      table.createdAt,
    ),
  ],
);