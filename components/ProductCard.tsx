"use client";

import Image from "next/image";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import type { Product, SalePriceTier } from "../app/sale/types";

type ProductCardProps = {
  product: Product;
  quantity: number;
  priceTier: SalePriceTier;
  onAdd: (product: Product) => void;
  onIncrease: (product: Product) => void;
  onDecrease: (product: Product) => void;
};

export default function ProductCard({
  product,
  quantity,
  priceTier,
  onAdd,
  onIncrease,
  onDecrease,
}: ProductCardProps) {
  const tierLabel =
    priceTier === "delivery-wholesale"
      ? "Delivery wholesale"
      : priceTier === "wholesale"
        ? "Wholesale"
        : "Retail";
  const tierPrice =
    priceTier === "delivery-wholesale"
      ? product.deliveryWholesalePrice
      : priceTier === "wholesale"
        ? product.wholesalePrice
        : product.retailPrice;

  return (
    <article className="group overflow-hidden rounded-lg border border-slate-800 bg-slate-900 transition hover:border-slate-700 sm:rounded-xl">
      <div className="relative aspect-[16/9] overflow-hidden bg-slate-800 sm:aspect-[5/4]">
        <Image
          src={product.image}
          alt={product.name}
          fill
          unoptimized
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-contain p-1.5 transition duration-300 group-hover:scale-105 sm:p-3"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />

        <span className="absolute left-1.5 top-1.5 rounded bg-slate-950/85 px-1.5 py-0.5 text-[9px] text-slate-300 sm:left-2 sm:top-2 sm:rounded-md sm:px-2 sm:py-1 sm:text-[10px]">
          {product.category}
        </span>
        <span className="absolute bottom-1.5 left-1.5 rounded border border-white/10 bg-slate-950/85 px-1.5 py-0.5 text-[9px] capitalize text-slate-200 sm:bottom-2 sm:left-2 sm:rounded-md sm:px-2 sm:py-1 sm:text-[10px]">
          {product.packType}
        </span>

        {quantity > 0 && (
          <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-slate-950">
            {quantity}
          </span>
        )}
      </div>

      <div className="p-2 sm:p-3">
        <p className="truncate text-[9px] font-medium uppercase tracking-wide text-slate-500 sm:text-[10px]">
          {product.brand}
        </p>

        <h3 className="mt-0.5 line-clamp-2 min-h-8 text-xs font-semibold leading-4 text-white sm:mt-1 sm:min-h-10 sm:text-sm sm:leading-5">
          {product.name}
        </h3>
        {product.hindiName && (
          <p className="mt-0.5 truncate text-[10px] text-slate-400 sm:text-xs" lang="hi">
            {product.hindiName}
          </p>
        )}

        <div className="mt-2 grid grid-cols-2 gap-x-1.5 gap-y-1 rounded-md bg-slate-800/70 p-1.5 sm:mt-3 sm:gap-x-2 sm:gap-y-1.5 sm:rounded-lg sm:p-2.5">
          <div>
            <p className="truncate text-[9px] text-slate-500 sm:text-[10px]">
              {tierLabel} / {product.packType}
            </p>
            <p className="text-xs font-bold text-white sm:text-sm">
              ₹{tierPrice.toFixed(2)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[9px] text-slate-500 sm:text-[10px]">MRP</p>
            <p className="text-xs font-semibold text-slate-200 sm:text-sm">
              ₹{product.mrp.toFixed(2)}
            </p>
          </div>
        </div>
        <p className="mt-1.5 truncate text-[9px] text-slate-500 sm:mt-2 sm:text-[10px]">
          {product.bulkPackSize} {product.packType} packs per {product.bulkPackType}
          {product.unitPrice ? ` · ${product.unitPrice} · ${product.unit}` : ` · ${product.unit}`}
        </p>

        <div className="mt-2 sm:mt-3">
          {quantity === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(product)}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-white text-[11px] font-semibold text-slate-950 transition hover:bg-slate-200 active:scale-[0.98] sm:h-10 sm:gap-2 sm:rounded-lg sm:text-xs"
            >
              <ShoppingCart size={15} />
              Add to Cart
            </button>
          ) : (
            <div className="flex h-10 items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-2">
              <button
                type="button"
                onClick={() => onDecrease(product)}
                aria-label={`Decrease ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-md text-white hover:bg-slate-700 sm:w-9"
              >
                <Minus size={14} />
              </button>

              <span className="text-sm font-bold text-white">{quantity}</span>

              <button
                type="button"
                onClick={() => onIncrease(product)}
                aria-label={`Increase ${product.name}`}
                className="flex h-8 w-8 items-center justify-center rounded-md text-white hover:bg-slate-700 sm:w-9"
              >
                <Plus size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}