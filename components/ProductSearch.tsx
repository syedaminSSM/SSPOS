"use client";

import { Search, X } from "lucide-react";

type ProductSearchProps = {
  search: string;
  onSearchChange: (value: string) => void;
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
};

export default function ProductSearch({
  search,
  onSearchChange,
  categories,
  selectedCategory,
  onCategoryChange,
}: ProductSearchProps) {
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          size={19}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
        />

        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label="Search products"
          placeholder="Search name, Hindi name, brand, category or pack..."
          className="h-12 w-full rounded-xl border border-slate-800 bg-slate-900 pl-11 pr-11 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-slate-600"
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

      <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1">
        {categories.map((category) => {
          const active = selectedCategory === category;

          return (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition ${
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