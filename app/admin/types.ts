
export type Product = {
  id: string;

  name: string;
  hindiName: string | null;
  brand: string | null;

  categoryId: string;
  categoryName: string;

  subCategoryId: string | null;
  subCategoryName: string | null;

  image1: string | null;
  image2: string | null;

  unit: string;
  unitPrice: number | null;

  packType: string | null;
  bulkPackType: string | null;
  bulkPackSize: number | null;

  retailPrice: number;
  wholesalePrice: number;
  deliveryWholesalePrice: number;
  mrp: number;

  isActive: boolean;
};
