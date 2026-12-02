 "use client";

import { useMemo, useState } from "react";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  alt?: string;
  image?: string;
};

const products: Product[] = [
  {
    id: 1,
    name: "Chocolate Wafer Bars",
    category: "Confectionery",
    price: 10,
    alt: "Chocolate-coated wafer bars on a white background",
    image:
      "https://www.shutterstock.com/shutterstock/photos/2741998229/display_1500/stock-photo-sweet-chocolate-coated-wafer-bars-isolated-on-white-2741998229.jpg",
  },
  {
    id: 2,
    name: "Assorted Pastries",
    category: "Bakery",
    price: 12,
    alt: "Assorted freshly baked pastries arranged in a box",
    image:
      "https://www.shutterstock.com/shutterstock/photos/2374798085/display_1500/stock-photo-box-of-various-freshly-baked-pastries-isolated-on-white-background-top-view-2374798085.jpg",
  },
  { id: 3, name: "Velvet Boots", category: "Footwear", price: 14 },
  { id: 4, name: "Summit Hiking", category: "Outdoor", price: 12 },
  { id: 5, name: "Zenith Glow", category: "Accessories", price: 15 },
  { id: 6, name: "Echo Elegance", category: "Accessories", price: 16 },
  { id: 7, name: "Classic Pumps", category: "Footwear", price: 12 },
  { id: 8, name: "Blaze Burst", category: "Footwear", price: 11 },
];

export default function SalesCatalog() {
  const [cart, setCart] = useState<Record<number, number>>({});
  const itemCount = Object.values(cart).reduce((total, count) => total + count, 0);
  const subtotal = useMemo(
    () =>
      products.reduce(
        (total, product) => total + product.price * (cart[product.id] ?? 0),
        0,
      ),
    [cart],
  );

  function addToCart(productId: number) {
    setCart((current) => ({
      ...current,
      [productId]: (current[productId] ?? 0) + 1,
    }));
  }

  return (
    <div className="mb-4">
      <div className="mb-6 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-white">Current sale</p>
          <p className="mt-1 text-xs text-slate-500">
            {itemCount} {itemCount === 1 ? "item" : "items"} in cart
          </p>
        </div>
        <p className="text-lg font-bold text-white">${subtotal.toFixed(2)}</p>
      </div>

      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {products.map((product) => (
          <li
            className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:border-slate-700 hover:bg-slate-900"
            key={product.id}
          >
            <div
              aria-label={product.alt}
              className={`relative flex h-36 items-end overflow-hidden p-5 ${
                product.id % 4 === 1
                  ? "bg-gradient-to-br from-blue-950 to-slate-900"
                  : product.id % 4 === 2
                    ? "bg-gradient-to-br from-violet-950 to-slate-900"
                    : product.id % 4 === 3
                      ? "bg-gradient-to-br from-cyan-950 to-slate-900"
                      : "bg-gradient-to-br from-emerald-950 to-slate-900"
              }`}
              role={product.image ? "img" : undefined}
              style={
                product.image
                  ? {
                      backgroundImage: `url("${product.image}")`,
                      backgroundPosition: "center",
                      backgroundRepeat: "no-repeat",
                      backgroundSize: "contain",
                    }
                  : undefined
              }
            >
              {!product.image && (
                <>
                  <span className="absolute -right-5 -top-10 size-36 rounded-full border border-white/10" />
                  <span className="absolute -right-1 -top-6 size-24 rounded-full border border-white/10" />
                </>
              )}
              <span className="relative rounded-full border border-white/10 bg-slate-950/75 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur">
                {product.category}
              </span>
              {cart[product.id] ? (
                <span className="absolute right-4 top-4 flex size-7 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">
                  {cart[product.id]}
                </span>
              ) : null}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold text-white">{product.name}</h2>
                <p className="text-sm font-bold text-slate-100">
                  ${product.price.toFixed(2)}
                </p>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                A sample catalog item for the point-of-sale workspace.
              </p>
              <button
                className="mt-5 w-full rounded-xl bg-blue-500 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
                onClick={() => addToCart(product.id)}
                type="button"
              >
                Add to sale
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}