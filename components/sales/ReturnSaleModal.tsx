"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, Banknote, RotateCcw, X } from "lucide-react";
import type { CompletedSale, Product, SalePriceTier } from "@/app/sale/types";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type ReturnMode = "same" | "different" | "cash";
type AdjustmentType = "none" | "refund" | "collect";
type ReturnReason = "expired" | "damaged" | "wrong-item" | "other";

type ReturnableItem = {
  sourceItemIndex: number;
  productId: string;
  productName: string;
  quantity: number;
  orderUnit: "pack" | "bulk";
  unitPrice: number;
  returnedQuantity: number;
};

type ReturnHistory = {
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

type SaleReturns = {
  items: ReturnableItem[];
  pricingTier: SalePriceTier;
  returns: ReturnHistory[];
};

type ReturnSaleModalProps = {
  sale: CompletedSale;
  onClose: () => void;
  onCompleted: () => void;
};

function isCatalogProduct(value: unknown): value is Product {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.brand === "string" &&
    typeof value.category === "string" &&
    typeof value.image === "string" &&
    typeof value.unit === "string" &&
    typeof value.bulkPackSize === "number" &&
    typeof value.retailPrice === "number" &&
    typeof value.wholesalePrice === "number" &&
    typeof value.deliveryWholesalePrice === "number"
  );
}

function isCatalogPayload(value: unknown): value is { products: Product[] } {
  return (
    isRecord(value) &&
    Array.isArray(value.products) &&
    value.products.every(isCatalogProduct)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isReturnHistory(value: unknown): value is ReturnHistory {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.sourceItemIndex === "number" &&
    typeof value.sourceProductId === "string" &&
    typeof value.quantity === "number" &&
    (value.returnType === "same" ||
      value.returnType === "different" ||
      value.returnType === "cash") &&
    typeof value.returnValue === "number" &&
    (typeof value.replacementProductId === "string" ||
      value.replacementProductId === null) &&
    (typeof value.replacementQuantity === "number" ||
      value.replacementQuantity === null) &&
    typeof value.replacementValue === "number" &&
    (value.adjustmentType === "none" ||
      value.adjustmentType === "refund" ||
      value.adjustmentType === "collect") &&
    typeof value.adjustmentAmount === "number" &&
    (value.reason === "expired" ||
      value.reason === "damaged" ||
      value.reason === "wrong-item" ||
      value.reason === "other") &&
    (typeof value.note === "string" || value.note === null) &&
    typeof value.createdAt === "string"
  );
}

function isSaleReturns(value: unknown): value is SaleReturns {
  return (
    isRecord(value) &&
    (value.pricingTier === "retail" ||
      value.pricingTier === "wholesale" ||
      value.pricingTier === "delivery-wholesale") &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        isRecord(item) &&
        typeof item.sourceItemIndex === "number" &&
        typeof item.productId === "string" &&
        typeof item.productName === "string" &&
        typeof item.quantity === "number" &&
        (item.orderUnit === "pack" || item.orderUnit === "bulk") &&
        typeof item.unitPrice === "number" &&
        typeof item.returnedQuantity === "number",
    ) &&
    Array.isArray(value.returns) &&
    value.returns.every(isReturnHistory)
  );
}

function getPrice(
  product: Product | undefined,
  tier: SalePriceTier,
  orderUnit: "pack" | "bulk",
) {
  if (!product) return 0;
  const price =
    tier === "wholesale"
      ? product.wholesalePrice
      : tier === "delivery-wholesale"
        ? product.deliveryWholesalePrice
        : product.retailPrice;
  return price * (orderUnit === "bulk" ? product.bulkPackSize : 1);
}

const fieldClass =
  "mt-1.5 h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none focus:border-blue-400";
const labelClass = "block text-xs font-medium text-slate-400";

export default function ReturnSaleModal({
  sale,
  onClose,
  onCompleted,
}: ReturnSaleModalProps) {
  const queryClient = useQueryClient();
  const [selectedItemIndex, setSelectedItemIndex] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [returnMode, setReturnMode] = useState<ReturnMode>("same");
  const [replacementProductId, setReplacementProductId] = useState("");
  const [replacementQuantity, setReplacementQuantity] = useState("1");
  const [replacementOrderUnit, setReplacementOrderUnit] = useState<
    "pack" | "bulk"
  >("pack");
  const [adjustmentType, setAdjustmentType] =
    useState<AdjustmentType>("none");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [reason, setReason] = useState<ReturnReason>("expired");
  const [note, setNote] = useState("");

  const catalogQuery = useQuery({
    queryKey: saleQueryKeys.catalog,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const payload = await requestJson("/api/catalog", { signal });
      if (!isCatalogPayload(payload)) {
        throw new Error("The server returned invalid catalog data.");
      }
      return payload.products;
    },
  });
  const returnsQuery = useQuery({
    queryKey: saleQueryKeys.returns(sale.id),
    queryFn: async ({ signal }) => {
      const payload = await requestJson(
        `/api/sales/${encodeURIComponent(sale.id)}/returns`,
        { signal },
      );
      if (!isSaleReturns(payload)) {
        throw new Error("The server returned invalid sale return details.");
      }
      return payload;
    },
  });

  const returnableItems = returnsQuery.data?.items ?? [];
  const catalogProducts = catalogQuery.data ?? [];
  const selectedItem =
    returnableItems.find(
      (item) => String(item.sourceItemIndex) === selectedItemIndex,
    ) ?? returnableItems.find((item) => item.quantity > item.returnedQuantity);
  const returnQuantity = Number(quantity);
  const returnValue =
    selectedItem && Number.isInteger(returnQuantity) && returnQuantity > 0
      ? Math.round(selectedItem.unitPrice * returnQuantity * 100) / 100
      : 0;
  const replacement = catalogProducts.find(
    (product) => product.id === replacementProductId,
  );
  const replacementPrice = returnsQuery.data && replacement
    ? getPrice(
        replacement,
        returnsQuery.data.pricingTier,
        replacementOrderUnit,
      )
    : 0;
  const exchangeValue =
    Math.round(replacementPrice * Number(replacementQuantity) * 100) / 100;
  const suggestedDirection: AdjustmentType =
    returnValue > exchangeValue
      ? "refund"
      : returnValue < exchangeValue
        ? "collect"
        : "none";
  const suggestedAmount = Math.abs(returnValue - exchangeValue);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedItem) throw new Error("Choose an item from the invoice.");
      const payload = await requestJson(
        `/api/sales/${encodeURIComponent(sale.id)}/returns`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceItemIndex: selectedItem.sourceItemIndex,
            sourceProductId: selectedItem.productId,
            quantity: returnQuantity,
            returnType: returnMode,
            reason,
            note,
            adjustmentType:
              returnMode === "cash"
                ? "refund"
                : returnMode === "same"
                  ? "none"
                  : adjustmentType,
            adjustmentAmount:
              returnMode === "cash"
                ? returnValue
                : returnMode === "same"
                  ? 0
                  : Number(adjustmentAmount || 0),
            ...(returnMode === "different"
              ? {
                  replacementProductId,
                  replacementQuantity: Number(replacementQuantity),
                  replacementOrderUnit,
                }
              : {}),
          }),
        },
      );
      if (!isRecord(payload) || !isRecord(payload.return)) {
        throw new Error("The server returned an invalid sale return.");
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: saleQueryKeys.returns(sale.id),
        }),
        queryClient.invalidateQueries({ queryKey: ["sales", "history"] }),
      ]);
      onCompleted();
    },
  });

  const totalReturned = useMemo(
    () =>
      (returnsQuery.data?.returns ?? []).reduce(
        (sum, entry) => sum + entry.returnValue,
        0,
      ),
    [returnsQuery.data?.returns],
  );
  const selectedRemaining = selectedItem
    ? selectedItem.quantity - selectedItem.returnedQuantity
    : 0;
  const invalidQuantity =
    !Number.isInteger(returnQuantity) ||
    returnQuantity < 1 ||
    returnQuantity > selectedRemaining;
  const invalidReplacementQuantity =
    !Number.isInteger(Number(replacementQuantity)) ||
    Number(replacementQuantity) < 1 ||
    Number(replacementQuantity) > 10000;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6">
      <button
        aria-label="Close return dialog"
        className="absolute inset-0"
        onClick={() => {
          if (!mutation.isPending) onClose();
        }}
        type="button"
      />
      <section
        aria-labelledby="return-title"
        aria-modal="true"
        className="relative flex max-h-[95dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        role="dialog"
      >
        <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">
              Return / exchange
            </p>
            <h2 className="mt-1 font-semibold text-white" id="return-title">
              Invoice {sale.invoiceNumber}
            </h2>
          </div>
          <button
            aria-label="Close return dialog"
            className="flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={() => {
              if (!mutation.isPending) onClose();
            }}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>

        <form className="min-h-0 overflow-y-auto p-4 sm:p-5" onSubmit={submit}>
          {returnsQuery.isPending ? (
            <div className="animate-pulse space-y-3">
              <div className="h-10 rounded-lg bg-slate-800" />
              <div className="h-24 rounded-lg bg-slate-800" />
            </div>
          ) : returnsQuery.error ? (
            <p className="text-sm text-rose-300" role="alert">
              {returnsQuery.error.message}
            </p>
          ) : returnableItems.every(
              (item) => item.returnedQuantity >= item.quantity,
            ) ? (
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
              <p className="font-semibold text-white">All invoice items returned</p>
              <p className="mt-1 text-sm text-slate-400">
                This invoice has no remaining returnable quantities.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-4 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-400">
                Previously returned value: ₹{totalReturned.toFixed(2)}
              </div>
              {(returnsQuery.data?.returns.length ?? 0) > 0 && (
                <section
                  aria-label="Previous returns for this invoice"
                  className="mb-4 divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-950"
                >
                  {returnsQuery.data?.returns.map((entry) => {
                    const itemName =
                      returnsQuery.data?.items.find(
                        (item) =>
                          item.sourceItemIndex === entry.sourceItemIndex,
                      )?.productName ?? "Invoice item";
                    const adjustmentLabel =
                      entry.adjustmentType === "refund"
                        ? `Refunded ₹${entry.adjustmentAmount.toFixed(2)}`
                        : entry.adjustmentType === "collect"
                          ? `Collected ₹${entry.adjustmentAmount.toFixed(2)}`
                          : "No cash adjustment";
                    return (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                        key={entry.id}
                      >
                        <span className="text-slate-300">
                          {itemName} × {entry.quantity} ·{" "}
                          {entry.returnType === "same"
                            ? "Same product"
                            : entry.returnType === "different"
                              ? "Exchange"
                              : "Cash return"}
                        </span>
                        <span className="text-slate-500">
                          {entry.reason.replace("-", " ")} · {adjustmentLabel}
                        </span>
                      </div>
                    );
                  })}
                </section>
              )}

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                <label className={labelClass}>
                  Invoice item
                  <select
                    className={fieldClass}
                    onChange={(event) => {
                      setSelectedItemIndex(event.target.value);
                      setQuantity("1");
                    }}
                    required
                    value={selectedItem?.sourceItemIndex ?? ""}
                  >
                    {returnableItems
                      .filter((item) => item.returnedQuantity < item.quantity)
                      .map((item) => (
                        <option
                          key={item.sourceItemIndex}
                          value={item.sourceItemIndex}
                        >
                          {item.productName} · {item.quantity - item.returnedQuantity} left
                        </option>
                      ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Quantity
                  <input
                    className={fieldClass}
                    max={selectedRemaining}
                    min={1}
                    onChange={(event) => setQuantity(event.target.value)}
                    required
                    type="number"
                    value={quantity}
                  />
                </label>
              </div>
              {selectedItem && (
                <p className="mt-2 text-sm text-slate-300">
                  Return value:{" "}
                  <span className="font-semibold text-white">
                    ₹{returnValue.toFixed(2)}
                  </span>
                  <span className="text-slate-500">
                    {" "}· ₹{selectedItem.unitPrice.toFixed(2)} per{" "}
                    {selectedItem.orderUnit}
                  </span>
                </p>
              )}

              <fieldset className="mt-5">
                <legend className="text-xs font-medium text-slate-400">
                  Customer receives
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {([
                    ["same", "Same product"],
                    ["different", "Different product"],
                    ["cash", "Cash refund"],
                  ] as const).map(([value, label]) => (
                    <button
                      aria-pressed={returnMode === value}
                      className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition ${
                        returnMode === value
                          ? "border-blue-400 bg-blue-500/10 text-blue-200"
                          : "border-slate-700 text-slate-300 hover:bg-slate-800"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                      disabled={value === "cash" && returnValue <= 0}
                      key={value}
                      onClick={() => setReturnMode(value)}
                      type="button"
                    >
                      {value === "cash" ? (
                        <Banknote aria-hidden="true" size={16} />
                      ) : value === "different" ? (
                        <ArrowLeftRight aria-hidden="true" size={16} />
                      ) : (
                        <RotateCcw aria-hidden="true" size={16} />
                      )}
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              {returnMode === "different" && (
                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_8rem]">
                    <label className={labelClass}>
                      Replacement product
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setReplacementProductId(event.target.value)
                        }
                        required
                        value={replacementProductId}
                      >
                        <option value="">Choose product</option>
                        {catalogProducts.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={labelClass}>
                      Quantity
                      <input
                        className={fieldClass}
                        min={1}
                        onChange={(event) =>
                          setReplacementQuantity(event.target.value)
                        }
                        required
                        type="number"
                        value={replacementQuantity}
                      />
                    </label>
                    <label className={labelClass}>
                      Unit
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setReplacementOrderUnit(
                            event.target.value as "pack" | "bulk",
                          )
                        }
                        value={replacementOrderUnit}
                      >
                        <option value="pack">Pack</option>
                        <option value="bulk">Bulk</option>
                      </select>
                    </label>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <label className={labelClass}>
                      Difference handling
                      <select
                        className={fieldClass}
                        onChange={(event) =>
                          setAdjustmentType(event.target.value as AdjustmentType)
                        }
                        value={adjustmentType}
                      >
                        <option value="none">No cash adjustment</option>
                        <option value="refund">Refund cash to customer</option>
                        <option value="collect">Collect cash from customer</option>
                      </select>
                    </label>
                    {adjustmentType !== "none" && (
                      <label className={labelClass}>
                        Cash amount (₹)
                        <input
                          className={fieldClass}
                          min="0.01"
                          max="100000000"
                          onChange={(event) =>
                            setAdjustmentAmount(event.target.value)
                          }
                          required
                          step="0.01"
                          type="number"
                          value={adjustmentAmount}
                        />
                      </label>
                    )}
                  </div>
                  {replacementProductId && (
                    <p className="mt-3 text-xs text-slate-400">
                      Suggested difference:{" "}
                      {suggestedDirection === "refund"
                        ? "refund"
                        : suggestedDirection === "collect"
                          ? "collect"
                          : "even"}{" "}
                      ₹{suggestedAmount.toFixed(2)}. Cashier may choose and enter
                      the actual adjustment.
                    </p>
                  )}
                </div>
              )}

              {returnMode === "cash" && (
                <p className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-200">
                  Cash refund to customer: ₹{returnValue.toFixed(2)}
                </p>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className={labelClass}>
                  Reason
                  <select
                    className={fieldClass}
                    onChange={(event) =>
                      setReason(event.target.value as ReturnReason)
                    }
                    value={reason}
                  >
                    <option value="expired">Expired</option>
                    <option value="damaged">Damaged</option>
                    <option value="wrong-item">Wrong item</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label className={labelClass}>
                  Note (optional)
                  <input
                    className={fieldClass}
                    maxLength={300}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Add return details"
                    value={note}
                  />
                </label>
              </div>

              {mutation.error && (
                <p className="mt-4 text-sm text-rose-300" role="alert">
                  {mutation.error.message}
                </p>
              )}
              <footer className="mt-5 flex justify-end gap-2 border-t border-slate-800 pt-4">
                <button
                  className="h-10 rounded-lg border border-slate-700 px-4 text-sm font-semibold text-slate-300 hover:bg-slate-800"
                  onClick={() => {
                    if (!mutation.isPending) onClose();
                  }}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="h-10 rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={
                    returnsQuery.isPending ||
                    mutation.isPending ||
                    !selectedItem ||
                    invalidQuantity ||
                    (returnMode === "different" &&
                      (!replacementProductId ||
                        invalidReplacementQuantity ||
                        (adjustmentType !== "none" &&
                          Number(adjustmentAmount) <= 0))
                    ) ||
                    (returnMode === "cash" && returnValue <= 0)
                  }
                  type="submit"
                >
                  {mutation.isPending ? "Recording…" : "Record return"}
                </button>
              </footer>
            </>
          )}
        </form>
      </section>
    </div>
  );
}
