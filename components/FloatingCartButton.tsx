"use client";

import { ShoppingCart } from "lucide-react";

type FloatingCartButtonProps = {
  itemCount: number;
  total: number;
  onClick: () => void;
};

export default function FloatingCartButton({
  itemCount,
  total,
  onClick,
}: FloatingCartButtonProps) {
  if (itemCount === 0) return null;

  return (
    <button
      type="button" 
      onClick={onClick}
      className="fixed bottom-20 left-5 right-5 z-40 mx-auto flex min-h-14 max-w-xl items-center justify-between rounded-xl bg-white px-4 text-slate-950 shadow-2xl transition hover:bg-slate-200 active:scale-[0.99] "
    >
      <span className="flex items-center gap-3">
        <span className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950 text-white">
          <ShoppingCart size={19} />

          <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-500 px-1 text-[10px] font-bold text-white">
            {itemCount}
          </span>
        </span>

        <span className="text-left">
          <span className="block text-sm font-bold">View Cart</span>
          <span className="block text-[11px] text-slate-600">
            {itemCount} {itemCount === 1 ? "item" : "items"} added
          </span>
        </span>
      </span>

      <span className="text-base font-bold">
        ₹{total.toFixed(2)}
      </span>
    </button>
  );
}