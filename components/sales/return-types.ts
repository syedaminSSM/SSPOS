import type { CompletedSale } from "@/app/sale/types";

export type ReturnMode = "same" | "different" | "cash";
export type AdjustmentType = "none" | "refund" | "collect";
export type ReturnReason = "expired" | "damaged" | "wrong-item" | "other";

export type ReturnHistory = {
  id: string;
  sourceItemIndex: number;
  sourceProductId: string;
  quantity: number;
  returnType: ReturnMode;
  returnValue: number;
  replacementProductId: string | null;
  replacementQuantity: number | null;
  replacementValue: number;
  adjustmentType: AdjustmentType;
  adjustmentAmount: number;
  reason: ReturnReason;
  note: string | null;
  createdAt: string;
};

export type ReturnReceiptData = {
  sale: CompletedSale;
  entry: ReturnHistory;
  sourceProductName: string;
  replacementProductName: string | null;
};
