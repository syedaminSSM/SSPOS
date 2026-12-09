"use client";

import { Search, X } from "lucide-react";
import type { SalePriceTier } from "@/app/sale/types";

type ProductSearchProps = {
  search: string;
  onSearchChange: (value: string) => void;
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  priceTier: SalePriceTier;
  onPriceTierChange: (tier: SalePriceTier) => void;
};

const priceTiers: { value: SalePriceTier; label: string }[] = [
  { value: "retail", label: "Retail" },
  { value: "wholesale", label: "Wholesale" },
  { value: "delivery-wholesale", label: "Delivery wholesale" },
];

export default function ProductSearch({
  search,
  onSearchChange,
  categories,
  selectedCategory,
  onCategoryChange,
  priceTier,
  onPriceTierChange,
}: ProductSearchProps) {
  return (
    <div className="space-y-2 sm:space-y-3">
      <div className="relative">
        <Search
          size={15}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
        />

        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Search products"
          placeholder="Search name, Hindi name, brand, category or pack..."
          className="h-9 w-full rounded-lg border border-slate-800 bg-slate-900 pl-10 pr-10 text-xs text-white outline-none transition placeholder:text-slate-500 focus:border-slate-600 sm:h-10 sm:rounded-xl sm:text-sm"
        />

        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X size={17} />
          </button>
        )}
      </div>

      <fieldset className="space-y-1">
        <legend className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 sm:text-xs">
          Sale price tier
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {priceTiers.map((tier) => (
            <button
              aria-pressed={priceTier === tier.value}
              className={`min-h-8 rounded-lg border px-1.5 py-1 text-[10px] font-semibold leading-tight transition sm:min-h-10 sm:rounded-xl sm:px-3 sm:text-sm ${
                priceTier === tier.value
                  ? "border-blue-400 bg-blue-500/15 text-blue-200 ring-1 ring-inset ring-blue-400/20"
                  : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-white"
              }`}
              key={tier.value}
              onClick={() => onPriceTierChange(tier.value)}
              type="button"
            >
              {tier.label}
            </button>
          ))}
        </div>
        <p className="hidden text-[11px] text-slate-500 sm:block">
          This tier updates every item in the current sale.
        </p>
      </fieldset>

      <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1">
        {categories.map((category) => {
          const active = selectedCategory === category;

          return (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[10px] font-medium transition sm:px-4 sm:py-2 sm:text-xs ${
                active
                  ? "border-white bg-white text-slate-950"
                  : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-white"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>
    </div>
  );
}