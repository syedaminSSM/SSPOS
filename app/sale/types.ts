export type ProductType =
  | "retail"
  | "wholesale"
  | "delivery-wholesale"
  | "custom";
export type SalePriceTier = Exclude<ProductType, "custom">;
export type CartOrderUnit = "pack" | "bulk";

export type CartItemType = {
  product: Product;
  quantity: number;
  type: ProductType;
  orderUnit: CartOrderUnit;
  price: number;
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
  name: string;
  hindiName?: string;
  brand: string;
  category: string;
  image: string;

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