"use client";

import { Bookmark, PackageCheck } from "lucide-react";
import type { Product, SalePriceTier } from "@/app/sale/types";
import ProductGrid from "@/components/sales/catalog/ProductGrid";
import ProductSearch from "@/components/sales/catalog/ProductSearch";
import type { getSaleTotals } from "@/store/sale-store";

type CartActions = {
  quantities: ReturnType<typeof getSaleTotals>["quantities"];
  itemCount: number;
  addProduct: (product: Product) => void;
  changeQuantity: (productId: string, quantity: number) => void;
};

type ProductCatalogProps = {
  products: Product[];
  totalProductCount: number;
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  priceTier: SalePriceTier;
  onPriceTierChange: (tier: SalePriceTier) => void;
  cart: CartActions;
  onOpenCart: () => void;
};

export default function ProductCatalog({
  products,
  totalProductCount,
  categories,
  selectedCategory,
  onCategoryChange,
  search,
  onSearchChange,
  priceTier,
  onPriceTierChange,
  cart,
  onOpenCart,
}: ProductCatalogProps) {
  return (
    <section
      aria-label="Product catalog"
      className="flex min-w-0 flex-col md:h-full md:min-h-0 md:overflow-hidden"
    >
      <div className="shrink-0 rounded-2xl border border-slate-800 bg-slate-900/70 p-2.5 sm:p-4">
        <ProductSearch
          categories={categories}
          onCategoryChange={onCategoryChange}
          onPriceTierChange={onPriceTierChange}
          onSearchChange={onSearchChange}
          priceTier={priceTier}
          search={search}
          selectedCategory={selectedCategory}
        />
      </div>

      <div className="mb-2 mt-4 flex shrink-0 items-center justify-between gap-3 md:mb-3">
        <div>
          <div className="flex items-center gap-2">
            <PackageCheck
              aria-hidden="true"
              className="text-blue-300"
              size={18}
            />
            <h2 className="text-base font-semibold text-white">
              Products
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {products.length} of {totalProductCount} products
            {cart.itemCount > 0 && ` · ${cart.itemCount} units in sale`}
          </p>
        </div>

        <button
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white md:hidden"
          onClick={onOpenCart}
          type="button"
        >
          <Bookmark aria-hidden="true" size={14} />
          Saved drafts
        </button>
      </div>

      {/* Mobile follows page scroll; wider layouts keep the catalog in its own pane. */}
      <div className="pb-4 md:panel-scroll md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:pb-3">
        <ProductGrid
          onAdd={cart.addProduct}
          onDecrease={(product) =>
            cart.changeQuantity(
              product.id,
              (cart.quantities[product.id] ?? 0) - 1,
            )
          }
          onIncrease={(product) =>
            cart.changeQuantity(
              product.id,
              (cart.quantities[product.id] ?? 0) + 1,
            )
          }
          priceTier={priceTier}
          products={products}
          quantities={cart.quantities}
        />
      </div>
    </section>
  );
}
