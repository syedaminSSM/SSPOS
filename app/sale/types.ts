export type ProductType =
  | "retail"
  | "wholesale"
  | "delivery-wholesale"
  | "custom";
export type SalePriceTier = Exclude<ProductType, "custom">;
export type CartOrderUnit = "pack" | "bulk";
export type DeliveryStatus = "unchecked" | "ready" | "delivered";

export type CartItemType = {
  product: Product;
  quantity: number;
  type: ProductType;
  orderUnit: CartOrderUnit;
  price: number;
  deliveryStatus: DeliveryStatus;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
};

export type PaymentMethod = "cash" | "upi" | "card" | "credit";

export type SaleDraft = {
  id: string;
  customer: Customer | null;
  items: CartItemType[];
  total: number;
  paymentMethod: PaymentMethod;
  pricingTier: SalePriceTier;
  amountPaid: number;
  updatedAt: string;
};

export type CompletedSale = {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  cashier: {
    id: string;
    name: string;
  };
  customer: Customer | null;
  items: CartItemType[];
  pricingTier: SalePriceTier;
  paymentMethod: PaymentMethod;
  total: number;
  amountPaid: number;
  credit: number;
};

export type PackType =
  | "piece"
  | "wrapper"
  | "polybag"
  | "pouch"
  | "jar"
  | "bottle"
  | "strip"
  | "box"
  | "tin"
  | "container"
  | "tray";

export type BulkPackType =
  | "carton"
  | "cardboard box"
  | "bag"
  | "crate"
  | "tray"
  | "bundle"
  | "sack";

export type Product = {
  id: string;
  sku?: string | null;
  barcode?: string | null;
  name: string;
  hindiName?: string;
  description?: string | null;
  brand: string;
  brandId?: string;
  category: string;
  categoryId?: string;
  subCategory?: string | null;
  subCategoryId?: string | null;
  image: string;
  image2?: string | null;

  // Combined quantity and unit, e.g. "80 pieces", "100 g"
  unit: string;

  // Display only, not used in calculations
  unitPrice?: string;

  packType: PackType;
  bulkPackType: BulkPackType;

  // Number of inner packs in one bulk pack
  bulkPackSize: number;

  retailPrice: number;
  wholesalePrice: number;
  deliveryWholesalePrice: number;
  mrp: number;
};