"use client";

import { useEffect } from "react";
import {
  ChevronDown,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";

import type {
  CartItemType,
  CartOrderUnit,
  ProductType,
} from "../app/sale/types";
import CartItem from "./CartItem";

type CartModalProps = {
  open: boolean;
  items: CartItemType[];
  total: number;
  onMinimize: () => void;
  onClose: () => void;
  onQuantityChange: (productId: string, quantity: number) => void;
  onPriceChange: (productId: string, price: number) => void;
  onTypeChange: (productId: string, type: ProductType) => void;
  onOrderUnitChange: (productId: string, orderUnit: CartOrderUnit) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
};

export default function CartModal({
  open,
  items,
  total,
  onMinimize,
  onClose,
  onQuantityChange,
  onPriceChange,
  onTypeChange,
  onOrderUnitChange,
  onRemove,
  onClear,
}: CartModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onMinimize();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onMinimize]);

  if (!open) return null;

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="fixed inset-0 z-[60]">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Minimize cart"
        onClick={onMinimize}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />

      {/* Cart panel */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="absolute inset-x-0 bottom-0 top-[5vh] mx-auto flex w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-700 bg-slate-950 shadow-2xl sm:top-[6vh] sm:rounded-2xl"
      >
        {/* Modal header */}
        <div className="shrink-0 border-b border-slate-800 bg-slate-950 px-4 pb-4 pt-1 sm:px-6 sm:pt-3">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onMinimize}
              aria-label="Minimize cart"
              className="flex h-9 w-14 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <ChevronDown size={25} />
            </button>
          </div>

          <div className="mt-1 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-white">
                <ShoppingCart size={19} />
              </div>

              <div>
                <h2
                  id="cart-title"
                  className="text-lg font-bold text-white"
                >
                  Your Cart
                </h2>

                <p className="text-xs text-slate-500">
                  {itemCount} {itemCount === 1 ? "unit" : "units"} · {items.length} products
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={onClear}
                  aria-label="Clear cart"
                  title="Clear cart"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 size={17} />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>
          </div>
        </div>

        {/* Cart items */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingCart size={36} className="text-slate-700" />
              <p className="mt-3 font-semibold text-white">
                Your cart is empty
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Minimize this panel and add some products.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <CartItem
                key={item.product.id}
                item={item}
                onQuantityChange={onQuantityChange}
                onPriceChange={onPriceChange}
                onTypeChange={onTypeChange}
                onOrderUnitChange={onOrderUnitChange}
                onRemove={onRemove}
              />
            ))
          )}
        </div>

        {/* Cart footer */}
        <div className="shrink-0 border-t border-slate-800 bg-slate-950 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">
                Subtotal · {itemCount} {itemCount === 1 ? "unit" : "units"}
              </p>
              <p className="mt-1 text-2xl font-bold text-white">
                ₹{total.toFixed(2)}
              </p>
            </div>

            <button
              type="button"
              disabled={items.length === 0}
              onClick={onMinimize}
              className="flex h-11 items-center justify-center rounded-lg bg-white px-5 text-sm font-semibold text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continue selecting
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}