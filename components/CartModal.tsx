
"use client";

import { useEffect } from "react";
import {
  CheckCircle2,
  ChevronDown,
  FilePlus2,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";

import type {
  CartItemType,
  CartOrderUnit,
  Customer,
  PaymentMethod,
  SalePriceTier,
  SaleDraft,
} from "@/app/sale/types";

import CartItem from "./CartItem";
import CustomerSelector from "./sales/CustomerSelector";
import DraftSelector from "./sales/DraftSelector";

type CartModalProps = {
  open: boolean;
  items: CartItemType[];
  total: number;
  customer: Customer | null;
  activeDraftId: string | null;
  paymentMethod: PaymentMethod;
  priceTier: SalePriceTier;
  amountPaid: number;
  actionState: "idle" | "saving-draft" | "completing";
  actionError: string;
  actionNotice: string;

  onCustomerChange: (customer: Customer | null) => void;
  onLoadDraft: (draft: SaleDraft) => void;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onAmountPaidChange: (amount: number) => void;
  onSaveDraft: () => void;
  onSaveAsNewDraft: () => void;
  onCompleteSale: () => void;
  onClose: () => void;
  onNewSale: () => void;
  onQuantityChange: (productId: string, quantity: number) => void;
  onPriceChange: (productId: string, price: number) => void;
  onOrderUnitChange: (
    productId: string,
    orderUnit: CartOrderUnit,
  ) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
};

const paymentOptions: {
  value: PaymentMethod;
  label: string;
}[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "credit", label: "Credit / Due" },
];

function formatCurrency(value: number) {
  return `₹${value.toFixed(2)}`;
}

export default function CartModal({
  open,
  items,
  total,
  customer,
  activeDraftId,
  paymentMethod,
  priceTier,
  amountPaid,
  actionState,
  actionError,
  actionNotice,
  onCustomerChange,
  onLoadDraft,
  onPaymentMethodChange,
  onAmountPaidChange,
  onSaveDraft,
  onSaveAsNewDraft,
  onCompleteSale,
  onClose,
  onNewSale,
  onQuantityChange,
  onPriceChange,
  onOrderUnitChange,
  onRemove,
  onClear,
}: CartModalProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const itemCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const isBusy = actionState !== "idle";

  const safeTotal = Math.max(0, total);
  const safeAmountPaid = Math.min(
    safeTotal,
    Math.max(0, Number.isFinite(amountPaid) ? amountPaid : 0),
  );

  const balance = Math.max(0, safeTotal - safeAmountPaid);

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <button
          type="button"
          aria-label="Close cart"
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Cart panel */}
      <aside
        id="sale-cart-panel"
        aria-labelledby="cart-title"
        aria-modal={open ? true : undefined}
        role={open ? "dialog" : "region"}
        className={`
          z-[80] flex min-h-0 flex-col overflow-hidden
          border border-slate-800 bg-slate-950
          shadow-2xl

          ${
            open
              ? "fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] h-[calc(100dvh-5rem-env(safe-area-inset-bottom))] max-h-[calc(100dvh-5rem-env(safe-area-inset-bottom))] rounded-t-2xl"
              : "hidden"
          }

          md:relative md:inset-auto md:flex
          md:h-full md:max-h-full md:min-h-0
          md:w-full
          md:z-auto
          md:rounded-2xl

          ${open ? "md:relative" : ""}
        `}
      >
        {/* HEADER */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-3 py-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <ShoppingCart size={19} />
            </div>

            <div className="min-w-0">
              <h2
                id="cart-title"
                className="truncate text-sm font-bold text-white sm:text-base"
              >
                {activeDraftId ? "Edit saved order" : "Current sale"}
              </h2>

              <p className="text-xs text-slate-500">
                {itemCount} units · {items.length} products
              </p>

              <p className="mt-0.5 text-[10px] capitalize text-blue-400">
                {priceTier.replace("-", " ")} pricing
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onNewSale}
              disabled={isBusy}
              className="flex h-9 items-center gap-1 rounded-lg border border-slate-700 px-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
              title="Start a new sale"
            >
              <Plus size={15} />
              <span className="hidden xl:inline">New sale</span>
            </button>

            <DraftSelector
              activeDraftId={activeDraftId}
              onLoad={onLoadDraft}
            />

            {items.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                disabled={isBusy}
                title="Clear cart"
                aria-label="Clear all cart items"
                className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
              >
                <Trash2 size={16} />
              </button>
            )}

            {/* Mobile minimize */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Minimize cart"
              className="flex size-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white md:hidden"
            >
              <ChevronDown size={20} />
            </button>
          </div>
        </header>

        {/* CUSTOMER SELECTOR */}
        <div className="shrink-0 border-b border-slate-800 bg-slate-950 px-3 py-3 sm:px-4">
          <CustomerSelector
            customer={customer}
            onChange={onCustomerChange}
          />
        </div>

        {/* CART ITEMS - INDEPENDENT SCROLL */}
        <div
          className="
            min-h-0 flex-1 overflow-y-auto overscroll-contain
            px-3 py-3 sm:px-4
            [scrollbar-width:thin]
            [scrollbar-color:#475569_transparent]
          "
        >
          {items.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center text-center">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-slate-900">
                <ShoppingCart size={28} className="text-slate-600" />
              </div>

              <p className="mt-4 text-sm font-semibold text-white">
                Your cart is empty
              </p>

              <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                Select products from the catalog to start creating a sale.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <CartItem
                  item={item}
                  key={item.product.id}
                  onOrderUnitChange={onOrderUnitChange}
                  onPriceChange={onPriceChange}
                  onQuantityChange={onQuantityChange}
                  onRemove={onRemove}
                />
              ))}
            </div>
          )}
        </div>

        {/* CHECKOUT FOOTER - FIXED */}
        <footer className="shrink-0 border-t border-slate-800 bg-slate-950 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-4">
          {/* Notifications */}
          {actionError && (
            <p
              role="alert"
              className="mb-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              {actionError}
            </p>
          )}

          {actionNotice && (
            <p
              role="status"
              className="mb-2 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
            >
              <CheckCircle2 size={15} className="shrink-0" />
              {actionNotice}
            </p>
          )}

          {/* Payment controls */}
          <div className="mb-3 grid grid-cols-2 gap-2.5">
            <label className="text-xs font-medium text-slate-400">
              Payment method

              <select
                value={paymentMethod}
                disabled={isBusy}
                onChange={(event) =>
                  onPaymentMethodChange(
                    event.target.value as PaymentMethod,
                  )
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
              >
                {paymentOptions.map((option) => (
                  <option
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

              <div className="relative mt-1.5">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                  ₹
                </span>

                <input
                  type="number"
                  min={0}
                  max={safeTotal}
                  step="0.01"
                  value={amountPaid}
                  disabled={isBusy}
                  onChange={(event) => {
                    const value = Number(event.target.value);

                    onAmountPaidChange(
                      Math.min(
                        safeTotal,
                        Math.max(0, Number.isFinite(value) ? value : 0),
                      ),
                    );
                  }}
                  className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 pl-7 pr-3 text-sm text-white outline-none transition focus:border-blue-500 disabled:opacity-50"
                />
              </div>
            </label>
          </div>

          {/* Total summary */}
          <div className="mb-3 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Order total
              </span>

              <span className="text-xl font-bold tabular-nums text-white">
                {formatCurrency(safeTotal)}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-2">
              <span className="text-xs text-slate-500">
                Remaining balance
              </span>

              <span className="text-sm font-semibold tabular-nums text-amber-400">
                {formatCurrency(balance)}
              </span>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={items.length === 0 || isBusy}
              onClick={onSaveDraft}
              className="flex h-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {actionState === "saving-draft"
                ? "Saving..."
                : activeDraftId
                  ? "Update draft"
                  : "Save draft"}
            </button>

            {activeDraftId && (
              <button
                type="button"
                disabled={items.length === 0 || isBusy}
                onClick={onSaveAsNewDraft}
                className="flex h-11 items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
              >
                <FilePlus2 size={15} />
                New draft
              </button>
            )}

            <button
              type="button"
              disabled={items.length === 0 || isBusy}
              onClick={onCompleteSale}
              className={`
                flex h-11 items-center justify-center rounded-xl
                bg-blue-600 px-3 text-sm font-bold text-white
                shadow-lg shadow-blue-950/30 transition
                hover:bg-blue-500 disabled:cursor-not-allowed
                disabled:opacity-40
                ${activeDraftId ? "col-span-2" : ""}
              `}
            >
              {actionState === "completing"
                ? "Completing..."
                : "Complete sale"}
            </button>
          </div>
        </footer>
      </aside>
    </>
  );
}
