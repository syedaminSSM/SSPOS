"use client";

import {
  ChevronDown,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import type { SaleDraft, SalePriceTier } from "@/app/sale/types";
import DraftSelector from "@/components/sales/cart/DraftSelector";

type CartPanelHeaderProps = {
  itemCount: number;
  productCount: number;
  activeDraftId: string | null;
  priceTier: SalePriceTier;
  hasItems: boolean;
  busy: boolean;
  onNewSale: () => void;
  onLoadDraft: (draft: SaleDraft) => void;
  onClear: () => void;
  onClose: () => void;
};

export default function CartPanelHeader({
  itemCount,
  productCount,
  activeDraftId,
  priceTier,
  hasItems,
  busy,
  onNewSale,
  onLoadDraft,
  onClear,
  onClose,
}: CartPanelHeaderProps) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-950 px-3 py-2.5 sm:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
          <ShoppingCart aria-hidden="true" size={19} />
        </span>
        <div className="min-w-0">
          <h2
            className="truncate text-sm font-bold text-white sm:text-base"
            id="cart-title"
          >
            {activeDraftId ? "Edit saved order" : "Current sale"}
          </h2>
          <p className="text-xs text-slate-500">
            {itemCount} units · {productCount} products
          </p>
          <p className="mt-0.5 text-[10px] capitalize text-blue-400">
            {priceTier.replace("-", " ")} pricing
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          className="flex h-9 items-center gap-1 rounded-lg border border-slate-700 px-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
          disabled={busy}
          onClick={onNewSale}
          title="Start a new sale"
          type="button"
        >
          <Plus aria-hidden="true" size={15} />
          <span className="hidden xl:inline">New sale</span>
        </button>
        <DraftSelector activeDraftId={activeDraftId} onLoad={onLoadDraft} />
        {hasItems && (
          <button
            aria-label="Clear all cart items"
            className="flex size-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
            disabled={busy}
            onClick={onClear}
            title="Clear cart"
            type="button"
          >
            <Trash2 aria-hidden="true" size={16} />
          </button>
        )}
        <button
          aria-label="Minimize cart"
          className="flex size-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white md:hidden"
          onClick={onClose}
          type="button"
        >
          <ChevronDown aria-hidden="true" size={20} />
        </button>
      </div>
    </header>
  );
}
