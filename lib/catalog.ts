import type { Product, SalePriceTier } from "@/app/sale/types";
import type { products } from "@/db/schema/catalog";

type CatalogProductRow = typeof products.$inferSelect & {
  brandName: string;
  categoryName: string;
  subCategoryName: string | null;
};

function formatCurrency(value: number) {
  return `₹${(value / 100).toFixed(2)}`;
}

export function toCatalogProduct(row: CatalogProductRow): Product {
  return {
    id: row.id,
    sku: row.sku,
    barcode: row.barcode,
    name: row.name,
    hindiName: row.hindiName ?? undefined,
    description: row.description,
    brand: row.brandName,
    brandId: row.brandId,
    category: row.categoryName,
    categoryId: row.categoryId,
    subCategory: row.subCategoryName,
    subCategoryId: row.subCategoryId,
    image: row.image1Path ?? "/file.svg",
    image2: row.image2Path,
    unit: row.unit,
    unitPrice:
      row.unitPricePaise === null
        ? undefined
        : formatCurrency(row.unitPricePaise),
    packType: (row.packType ?? "piece") as Product["packType"],
    bulkPackType: (row.bulkPackType ?? "carton") as Product["bulkPackType"],
    bulkPackSize: row.bulkPackSize,
    retailPrice: row.retailPricePaise / 100,
    wholesalePrice: row.wholesalePricePaise / 100,
    deliveryWholesalePrice: row.deliveryWholesalePricePaise / 100,
    mrp: row.mrpPaise / 100,
  };
}

export function toCatalogProductRow(
  row: CatalogProductRow,
) {
  return toCatalogProduct(row);
}

export function getTierPrice(
  product: Pick<Product, "retailPrice" | "wholesalePrice" | "deliveryWholesalePrice">,
  tier: SalePriceTier,
  orderUnit: "pack" | "bulk",
  bulkPackSize: number,
) {
  const packPrice =
    tier === "wholesale"
      ? product.wholesalePrice
      : tier === "delivery-wholesale"
        ? product.deliveryWholesalePrice
        : product.retailPrice;
  return packPrice * (orderUnit === "bulk" ? bulkPackSize : 1);
}
