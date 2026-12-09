"use client";

import { CheckCircle2, FilePlus2 } from "lucide-react";
import type { PaymentMethod } from "@/app/sale/types";

type CartCheckoutFooterProps = {
  lineCount: number;
  activeDraftId: string | null;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  total: number;
  currentSaleTotal: number;
  previousCreditBalance: number;
  previousCreditIncluded: boolean;
  actionState: "idle" | "saving-draft" | "completing";
  actionError: string;
  actionNotice: string;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onAmountPaidChange: (amount: number) => void;
  onSaveDraft: () => void;
  onSaveAsNewDraft: () => void;
  onCompleteSale: () => void;
};

const paymentOptions: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "credit", label: "Credit / Due" },
];

function formatCurrency(value: number) {
  return `₹${value.toFixed(2)}`;
}

export default function CartCheckoutFooter({
  lineCount,
  activeDraftId,
  paymentMethod,
  amountPaid,
  total,
  currentSaleTotal,
  previousCreditBalance,
  previousCreditIncluded,
  actionState,
  actionError,
  actionNotice,
  onPaymentMethodChange,
  onAmountPaidChange,
  onSaveDraft,
  onSaveAsNewDraft,
  onCompleteSale,
}: CartCheckoutFooterProps) {
  const isBusy = actionState !== "idle";
  const safeTotal = Math.max(0, total);
  const safeAmountPaid = Math.min(
    safeTotal,
    Math.max(0, Number.isFinite(amountPaid) ? amountPaid : 0),
  );
  const balance = Math.max(0, safeTotal - safeAmountPaid);

  return (
    <footer className="shrink-0 border-t border-slate-800 bg-slate-950 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-4">
      {actionError && (
        <p
          className="mb-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300"
          role="alert"
        >
          {actionError}
        </p>
      )}
      {actionNotice && (
        <p
          className="mb-2 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" className="shrink-0" size={15} />
          {actionNotice}
        </p>
      )}

      <div className="mb-2 grid grid-cols-2 gap-2">
        <label className="text-xs font-medium text-slate-400">
          Payment method
          <select
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
            disabled={isBusy}
            onChange={(event) =>
              onPaymentMethodChange(event.target.value as PaymentMethod)
            }
            value={paymentMethod}
          >
            {paymentOptions.map((option) => (
              <option
                disabled={
                  previousCreditIncluded && option.value === "credit"
                }
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-medium text-slate-400">
          Paid now
          <span className="relative mt-1.5 block">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
              ₹
            </span>
            <input
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 pl-7 pr-3 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
              disabled={isBusy}
              max={safeTotal}
              min={0}
              onChange={(event) => {
                const value = Number(event.target.value);
                onAmountPaidChange(
                  Math.min(
                    safeTotal,
                    Math.max(0, Number.isFinite(value) ? value : 0),
                  ),
                );
              }}
              step="0.01"
              type="number"
              value={amountPaid}
            />
          </span>
        </label>
      </div>

      <div className="mb-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2">
        {previousCreditIncluded && (
          <div className="mb-1.5 space-y-1 border-b border-slate-800 pb-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Current sale</span>
              <span className="text-xs font-medium tabular-nums text-slate-300">
                {formatCurrency(currentSaleTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-amber-200">Previous credit</span>
              <span className="text-xs font-medium tabular-nums text-amber-200">
                {formatCurrency(previousCreditBalance)}
              </span>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400">
            {previousCreditIncluded ? "Combined amount due" : "Order total"}
          </span>
          <span className="text-xl font-bold tabular-nums text-white">
            {formatCurrency(safeTotal)}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between border-t border-slate-800 pt-1.5">
          <span className="text-xs text-slate-500">Remaining balance</span>
          <span className="text-sm font-semibold tabular-nums text-amber-400">
            {formatCurrency(balance)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          className="flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          disabled={lineCount === 0 || isBusy}
          onClick={onSaveDraft}
          type="button"
        >
          {actionState === "saving-draft"
            ? "Saving..."
            : activeDraftId
              ? "Update draft"
              : "Save draft"}
        </button>
        {activeDraftId && (
          <button
            className="flex h-11 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
            disabled={lineCount === 0 || isBusy}
            onClick={onSaveAsNewDraft}
            type="button"
          >
            <FilePlus2 aria-hidden="true" size={15} />
            New draft
          </button>
        )}
        <button
          className={`flex h-11 items-center justify-center rounded-xl bg-blue-600 px-3 text-sm font-bold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 ${
            activeDraftId ? "col-span-2" : ""
          }`}
          disabled={lineCount === 0 || isBusy}
          onClick={onCompleteSale}
          type="button"
        >
          {actionState === "completing" ? "Completing..." : "Complete sale"}
        </button>
      </div>
    </footer>
  );
}
