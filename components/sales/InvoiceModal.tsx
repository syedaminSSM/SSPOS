"use client";

import { useState } from "react";
import { MessageCircle, Printer, Share2, Undo2, X } from "lucide-react";
import type { CompletedSale } from "@/app/sale/types";

type InvoiceModalProps = {
  sale: CompletedSale;
  onReturn: () => void;
};

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function getShareText(sale: CompletedSale) {
  const lines = [
    `Invoice ${sale.invoiceNumber}`,
    ...sale.items.map(
      (item) =>
        `${item.product.name} × ${item.quantity} - ${currency.format(item.quantity * item.price)}`,
    ),
    `Total: ${currency.format(sale.total)}`,
    `Paid: ${currency.format(sale.amountPaid)}`,
    `Credit: ${currency.format(sale.credit)}`,
  ];
  return lines.join("\n");
}

export default function InvoiceModal({
  sale,
  onReturn,
}: InvoiceModalProps) {
  const [shareError, setShareError] = useState("");

  async function shareInvoice() {
    setShareError("");
    if (!navigator.share) {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(getShareText(sale))}`,
        "_blank",
        "noopener,noreferrer",
      );
      return;
    }

    try {
      await navigator.share({
        title: `Invoice ${sale.invoiceNumber}`,
        text: getShareText(sale),
      });
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setShareError("Unable to share this invoice from this device.");
      }
    }
  }

  function shareOnWhatsApp() {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(getShareText(sale))}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <div className="invoice-print fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6">
      <button
        aria-label="Close invoice"
        className="no-print absolute inset-0"
        onClick={onReturn}
        type="button"
      />
      <section
        aria-labelledby="invoice-title"
        aria-modal="true"
        className="relative flex max-h-[95dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
        role="dialog"
      >
        <header className="no-print flex items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-5">
          <div>
            <h2 className="font-semibold text-white" id="invoice-title">
              Sale details invoice
            </h2>
            <p className="text-xs text-slate-400">3-inch receipt format</p>
          </div>
          <button
            aria-label="Return to sale"
            className="flex size-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={onReturn}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <article className="receipt mx-auto w-full max-w-[3in] bg-white p-3 font-mono text-[10px] leading-[1.4] text-black">
            <div className="border-b border-dashed border-black pb-2">
              <p className="text-center text-[12px] font-bold">
                SALE DETAILS INVOICE
              </p>
              <div className="mt-2 flex justify-between gap-2">
                <span>#{sale.invoiceNumber}</span>
                <span>
                  {new Date(sale.createdAt).toLocaleDateString("en-IN")}
                </span>
              </div>
              <p className="mt-1 capitalize">
                Price tier: {sale.pricingTier.replace("-", " ")}
              </p>
            </div>

            <div className="border-b border-dashed border-black py-2">
              <p className="font-bold">Customer</p>
              <p>{sale.customer?.name ?? "Walk-in customer"}</p>
              {sale.customer?.phone && <p>{sale.customer.phone}</p>}
              {sale.customer?.address && <p>{sale.customer.address}</p>}
            </div>

            <table className="my-2 w-full table-fixed text-left">
              <thead>
                <tr className="border-b border-black">
                  <th className="w-[36%] pb-1">Items</th>
                  <th className="w-[12%] pb-1 text-right">Qnt</th>
                  <th className="w-[17%] pb-1 text-right">Rate</th>
                  <th className="w-[17%] pb-1 text-right">MRP</th>
                  <th className="w-[18%] pb-1 text-right">Amt</th>
                </tr>
              </thead>
              <tbody>
                {sale.items.map((item) => (
                  <tr className="align-top" key={item.product.id}>
                    <td className="break-words py-1 pr-1">
                      {item.product.name}
                    </td>
                    <td className="py-1 text-right">{item.quantity}</td>
                    <td className="py-1 text-right">
                      {currency.format(item.price)}
                    </td>
                    <td className="py-1 text-right">
                      {currency.format(item.product.mrp)}
                    </td>
                    <td className="py-1 text-right">
                      {currency.format(item.quantity * item.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="space-y-1 border-t border-dashed border-black pt-2">
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span>{currency.format(sale.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Paid ({sale.paymentMethod.toUpperCase()})</span>
                <span>{currency.format(sale.amountPaid)}</span>
              </div>
              <div className="flex justify-between">
                <span>Credit</span>
                <span>{currency.format(sale.credit)}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span>Cashier</span>
                <span>{sale.cashier.name}</span>
              </div>
            </div>
            <p className="mt-3 border-t border-dashed border-black pt-2 text-center">
              Thank you for your business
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
            onClick={() => void shareInvoice()}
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
            onClick={onReturn}
            type="button"
          >
            <Undo2 aria-hidden="true" size={15} />
            Return
          </button>
        </footer>
      </section>
    </div>
  );
}
