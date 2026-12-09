import ProductCard from "@/components/sales/catalog/ProductCard";
import type { Product, SalePriceTier } from "@/app/sale/types";

type ProductGridProps = {
  products: Product[];
  quantities: Record<string, number>;
  priceTier: SalePriceTier;
  onAdd: (product: Product) => void;
  onIncrease: (product: Product) => void;
  onDecrease: (product: Product) => void;
};

export default function ProductGrid({
  products,
  quantities,
  priceTier,
  onAdd,
  onIncrease,
  onDecrease,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-800 py-16 text-center">
        <p className="text-sm font-medium text-slate-300">
          No products found
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Try another search or category.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          priceTier={priceTier}
          quantity={quantities[product.id] ?? 0}
          onAdd={onAdd}
          onIncrease={onIncrease}
          onDecrease={onDecrease}
        />
      ))}
    </div>
  );
}