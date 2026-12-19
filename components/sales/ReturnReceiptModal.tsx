"use client";

import { useState } from "react";
import { FileText, MessageCircle, Printer, Share2, X } from "lucide-react";
import type { ReturnReceiptData } from "@/components/sales/return-types";

type ReturnReceiptModalProps = {
  receipt: ReturnReceiptData;
  onClose: () => void;
  onViewOriginalInvoice: () => void;
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function getShareText({
  sale,
  entry,
  sourceProductName,
  replacementProductName,
}: ReturnReceiptData) {
  const lines = [
    `Return receipt ${entry.id.slice(0, 8).toUpperCase()}`,
    `Original invoice: ${sale.invoiceNumber}`,
    `Returned: ${sourceProductName} × ${entry.quantity}`,
    `Return value: ${currency.format(entry.returnValue)}`,
  ];

  if (entry.returnType !== "cash") {
    lines.push(
      `Replacement: ${replacementProductName ?? "Replacement item"} × ${entry.replacementQuantity ?? 0}`,
      `Replacement value: ${currency.format(entry.replacementValue)}`,
    );
  }
  if (entry.adjustmentType !== "none") {
    lines.push(
      `${entry.adjustmentType === "refund" ? "Refunded" : "Collected"}: ${currency.format(entry.adjustmentAmount)}`,
    );
  }

  return lines.join("\n");
}

export default function ReturnReceiptModal({
  receipt,
  onClose,
  onViewOriginalInvoice,
}: ReturnReceiptModalProps) {
  const [shareError, setShareError] = useState("");
  const { sale, entry, sourceProductName, replacementProductName } = receipt;

  async function shareReceipt() {
    setShareError("");
    const text = getShareText(receipt);
    if (!navigator.share) {
      shareOnWhatsApp();
      return;
    }

    try {
      await navigator.share({
        title: `Return receipt ${entry.id.slice(0, 8).toUpperCase()}`,
        text,
      });
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setShareError("Unable to share this return receipt from this device.");
      }
    }
  }

  function shareOnWhatsApp() {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(getShareText(receipt))}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  const outcome =
    entry.returnType === "cash"
      ? "Cash refund"
      : entry.returnType === "same"
        ? "Same-product replacement"
        : "Product exchange";
  const adjustmentLabel =
    entry.adjustmentType === "refund"
      ? "Refunded"
      : entry.adjustmentType === "collect"
        ? "Collected"
        : "No cash adjustment";

  return (
    <div className="invoice-print fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6">
      <button
        aria-label="Close return receipt"
        className="no-print absolute inset-0"
        onClick={onClose}
        type="button"
      />
      <section
        aria-labelledby="return-receipt-title"
        aria-modal="true"
        className="relative flex max-h-[95dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        role="dialog"
      >
        <header className="no-print flex items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-semibold text-white" id="return-receipt-title">
              Return / exchange receipt
            </h2>
            <p className="text-xs text-slate-400">3-inch receipt format</p>
          </div>
          <button
            aria-label="Close return receipt"
            className="flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <article className="receipt mx-auto w-full max-w-[3in] bg-white p-3 font-mono text-[10px] leading-[1.4] text-black">
            <div className="border-b border-dashed border-black pb-2">
              <p className="text-center text-[12px] font-bold">
                RETURN / EXCHANGE RECEIPT
              </p>
              <div className="mt-2 flex justify-between gap-2">
                <span>#{entry.id.slice(0, 8).toUpperCase()}</span>
                <span>
                  {new Date(entry.createdAt).toLocaleDateString("en-IN")}
                </span>
              </div>
              <p className="mt-1">Original invoice: {sale.invoiceNumber}</p>
            </div>

            <div className="border-b border-dashed border-black py-2">
              <p className="font-bold">Customer</p>
              <p>{sale.customer?.name ?? "Walk-in customer"}</p>
              {sale.customer?.phone && <p>{sale.customer.phone}</p>}
              {sale.customer?.address && <p>{sale.customer.address}</p>}
            </div>

            <div className="space-y-1 border-b border-dashed border-black py-2">
              <p className="font-bold">Returned item</p>
              <div className="flex justify-between gap-2">
                <span className="break-words">
                  {sourceProductName} × {entry.quantity}
                </span>
                <span>{currency.format(entry.returnValue)}</span>
              </div>
            </div>

            <div className="space-y-1 border-b border-dashed border-black py-2">
              <p className="font-bold">Outcome: {outcome}</p>
              {entry.returnType !== "cash" && (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="break-words">
                      {replacementProductName ?? "Replacement item"} ×{" "}
                      {entry.replacementQuantity ?? 0}
                    </span>
                    <span>{currency.format(entry.replacementValue)}</span>
                  </div>
                </>
              )}
              {entry.adjustmentType !== "none" && (
                <div className="flex justify-between">
                  <span>{adjustmentLabel}</span>
                  <span>{currency.format(entry.adjustmentAmount)}</span>
                </div>
              )}
              <p>Reason: {entry.reason.replace("-", " ")}</p>
              {entry.note && <p>Note: {entry.note}</p>}
            </div>

            <div className="space-y-1 border-b border-dashed border-black py-2">
              <div className="flex justify-between font-bold">
                <span>Returned value</span>
                <span>{currency.format(entry.returnValue)}</span>
              </div>
              {entry.returnType !== "cash" && (
                <div className="flex justify-between">
                  <span>Replacement value</span>
                  <span>{currency.format(entry.replacementValue)}</span>
                </div>
              )}
              {entry.adjustmentType !== "none" && (
                <div className="flex justify-between font-bold">
                  <span>{adjustmentLabel}</span>
                  <span>{currency.format(entry.adjustmentAmount)}</span>
                </div>
              )}
            </div>
            <p className="pt-2 text-center">
              Keep this receipt with the original invoice
            </p>
          </article>
        </div>

        {shareError && (
          <p className="no-print px-4 pb-2 text-xs text-rose-300" role="alert">
            {shareError}
          </p>
        )}
        <footer className="no-print grid grid-cols-2 gap-2 border-t border-slate-800 p-3 sm:grid-cols-4">
          <button
            className="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            onClick={() => window.print()}
            type="button"
          >
            <Printer aria-hidden="true" size={15} />
            Print
          </button>
          <button
            className="flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            onClick={() => void shareReceipt()}
            type="button"
          >
            <Share2 aria-hidden="true" size={15} />
            Share
          </button>
          <button
            className="flex h-10 items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
            onClick={shareOnWhatsApp}
            type="button"
          >
            <MessageCircle aria-hidden="true" size={15} />
            WhatsApp
          </button>
          <button
            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-500 text-xs font-semibold text-white hover:bg-blue-400"
            onClick={onViewOriginalInvoice}
            type="button"
          >
            <FileText aria-hidden="true" size={15} />
            Original invoice
          </button>
        </footer>
      </section>
    </div>
  );
}
