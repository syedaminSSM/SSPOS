import ProductCard from "./ProductCard";
import type { Product } from "../app/sale/types";

type ProductGridProps = {
  products: Product[];
  quantities: Record<string, number>;
  onAdd: (product: Product) => void;
  onIncrease: (product: Product) => void;
  onDecrease: (product: Product) => void;
};

export default function ProductGrid({
  products,
  quantities,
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
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          quantity={quantities[product.id] ?? 0}
          onAdd={onAdd}
          onIncrease={onIncrease}
          onDecrease={onDecrease}
        />
      ))}
    </div>
  );
}