import {
  isRecord,
  parseMoneyPaise,
  parseName,
  parseOptionalText,
  parseProductImagePath,
} from "@/lib/catalog-api";

const packTypes = [
  "piece",
  "wrapper",
  "polybag",
  "pouch",
  "jar",
  "bottle",
  "strip",
  "box",
  "tin",
  "container",
  "tray",
] as const;
const bulkPackTypes = [
  "carton",
  "cardboard box",
  "bag",
  "crate",
  "tray",
  "bundle",
  "sack",
] as const;

export type CatalogProductInput = {
  sku: string | null;
  barcode: string | null;
  name: string;
  hindiName: string;
  description: string | null;
  brandId: string;
  categoryId: string;
  subCategoryId: string | null;
  image1Path: string | null;
  image2Path: string | null;
  unit: string;
  unitPricePaise: number | null;
  packType: (typeof packTypes)[number];
  bulkPackType: (typeof bulkPackTypes)[number];
  bulkPackSize: number;
  retailPricePaise: number;
  wholesalePricePaise: number;
  deliveryWholesalePricePaise: number;
  mrpPaise: number;
  isActive: boolean;
};

export function parseCatalogProductInput(value: unknown):
  | { success: true; data: CatalogProductInput }
  | { success: false; error: string } {
  if (!isRecord(value)) {
    return { success: false, error: "Valid product details are required." };
  }

  const name = parseName(value.name, "Product name");
  if ("error" in name) return { success: false, error: name.error ?? "Invalid product name." };
  const hindiName = parseName(value.hindiName, "Hindi name");
  if ("error" in hindiName) {
    return { success: false, error: hindiName.error ?? "Hindi name is required." };
  }
  const description = parseOptionalText(value.description, "Description", 2000);
  if ("error" in description) return { success: false, error: description.error ?? "Invalid description." };
  const sku = parseOptionalText(value.sku, "SKU", 80);
  if ("error" in sku) return { success: false, error: sku.error ?? "Invalid SKU." };
  const barcode = parseOptionalText(value.barcode, "Barcode", 80);
  if ("error" in barcode) return { success: false, error: barcode.error ?? "Invalid barcode." };
  const unit = parseName(value.unit, "Unit / package size");
  if ("error" in unit) return { success: false, error: unit.error ?? "Invalid unit." };

  for (const [field, label] of [
    ["brandId", "brand"],
    ["categoryId", "category"],
  ] as const) {
    if (typeof value[field] !== "string" || value[field].length > 100) {
      return { success: false, error: `Choose a valid ${label}.` };
    }
  }
  if (
    value.subCategoryId !== undefined &&
    value.subCategoryId !== null &&
    (typeof value.subCategoryId !== "string" ||
      value.subCategoryId.length > 100)
  ) {
    return { success: false, error: "Choose a valid sub-category." };
  }

  const image1Path = parseProductImagePath(value.image1Path, "Product image");
  if ("error" in image1Path) {
    return { success: false, error: image1Path.error ?? "Invalid product image." };
  }
  const image2Path = parseProductImagePath(value.image2Path, "Second product image");
  if ("error" in image2Path) {
    return { success: false, error: image2Path.error ?? "Invalid second product image." };
  }

  if (!(packTypes as readonly unknown[]).includes(value.packType)) {
    return { success: false, error: "Choose a valid pack type." };
  }
  if (!(bulkPackTypes as readonly unknown[]).includes(value.bulkPackType)) {
    return { success: false, error: "Choose a valid bulk pack type." };
  }
  const bulkPackSize = value.bulkPackSize;
  if (
    typeof bulkPackSize !== "number" ||
    !Number.isInteger(bulkPackSize) ||
    bulkPackSize < 1 ||
    bulkPackSize > 100000
  ) {
    return { success: false, error: "Bulk pack size must be a positive whole number." };
  }

  const retailPrice = parseMoneyPaise(value.retailPrice, "Retail price");
  if ("error" in retailPrice) return { success: false, error: retailPrice.error ?? "Invalid retail price." };
  const wholesalePrice = parseMoneyPaise(value.wholesalePrice, "Wholesale price");
  if ("error" in wholesalePrice) {
    return { success: false, error: wholesalePrice.error ?? "Invalid wholesale price." };
  }
  const deliveryWholesalePrice = parseMoneyPaise(
    value.deliveryWholesalePrice,
    "Delivery wholesale price",
  );
  if ("error" in deliveryWholesalePrice) {
    return { success: false, error: deliveryWholesalePrice.error ?? "Invalid delivery wholesale price." };
  }
  const mrp = parseMoneyPaise(value.mrp, "MRP");
  if ("error" in mrp) return { success: false, error: mrp.error ?? "Invalid MRP." };

  let unitPricePaise: number | null = null;
  if (value.unitPrice !== undefined && value.unitPrice !== null && value.unitPrice !== "") {
    const unitPrice = parseMoneyPaise(value.unitPrice, "Unit price");
    if ("error" in unitPrice) {
      return { success: false, error: unitPrice.error ?? "Invalid unit price." };
    }
    unitPricePaise = unitPrice.value;
  }
  if (value.isActive !== undefined && typeof value.isActive !== "boolean") {
    return { success: false, error: "Product status must be active or inactive." };
  }

  return {
    success: true,
    data: {
      sku: sku.value,
      barcode: barcode.value,
      name: name.value,
      hindiName: hindiName.value,
      description: description.value,
      brandId: value.brandId as string,
      categoryId: value.categoryId as string,
      subCategoryId:
        typeof value.subCategoryId === "string" ? value.subCategoryId : null,
      image1Path: image1Path.value,
      image2Path: image2Path.value,
      unit: unit.value,
      unitPricePaise,
      packType: value.packType as CatalogProductInput["packType"],
      bulkPackType: value.bulkPackType as CatalogProductInput["bulkPackType"],
      bulkPackSize,
      retailPricePaise: retailPrice.value,
      wholesalePricePaise: wholesalePrice.value,
      deliveryWholesalePricePaise: deliveryWholesalePrice.value,
      mrpPaise: mrp.value,
      isActive: value.isActive !== false,
    },
  };
}
