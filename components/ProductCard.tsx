"use client";

import Image from "next/image";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import type { Product } from "../app/sale/types";

type ProductCardProps = {
  product: Product;
  quantity: number;
  onAdd: (product: Product) => void;
  onIncrease: (product: Product) => void;
  onDecrease: (product: Product) => void;
};

export default function ProductCard({
  product,
  quantity,
  onAdd,
  onIncrease,
  onDecrease,
}: ProductCardProps) {
  return (
    <article className="group overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition hover:border-slate-700">
      <div className="relative aspect-[5/4] overflow-hidden bg-slate-800">
        <Image
          src={product.image}
          alt={product.name}
          fill
          unoptimized
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-contain p-3 transition duration-300 group-hover:scale-105"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />

        <span className="absolute left-2 top-2 rounded-md bg-slate-950/85 px-2 py-1 text-[10px] text-slate-300">
          {product.category}
        </span>
        <span className="absolute bottom-2 left-2 rounded-md border border-white/10 bg-slate-950/85 px-2 py-1 text-[10px] capitalize text-slate-200">
          {product.packType}
        </span>

        {quantity > 0 && (
          <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-slate-950">
            {quantity}
          </span>
        )}
      </div>

      <div className="p-3">
        <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
          {product.brand}
        </p>

        <h3 className="mt-1 min-h-10 text-sm font-semibold leading-5 text-white">
          {product.name}
        </h3>
        {product.hindiName && (
          <p className="mt-0.5 truncate text-xs text-slate-400" lang="hi">
            {product.hindiName}
          </p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1.5 rounded-lg bg-slate-800/70 p-2.5">
          <div>
            <p className="text-[10px] text-slate-500">Retail / {product.packType}</p>
            <p className="text-sm font-bold text-white">
              ₹{product.retailPrice.toFixed(2)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-500">Wholesale</p>
            <p className="text-sm font-semibold text-slate-200">
              ₹{product.wholesalePrice.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-500">Delivery wholesale</p>
            <p className="text-xs font-semibold text-slate-300">
              ₹{product.deliveryWholesalePrice.toFixed(2)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-500">MRP</p>
            <p className="text-xs font-medium text-slate-400">
              ₹{product.mrp.toFixed(2)}
            </p>
          </div>
        </div>
        <p className="mt-2 truncate text-[10px] text-slate-500">
          {product.bulkPackSize} {product.packType} packs per {product.bulkPackType}
          {product.unitPrice ? ` · ${product.unitPrice} · ${product.unit}` : ` · ${product.unit}`}
        </p>

        <div className="mt-3">
          {quantity === 0 ? (
            <button
              type="button"
              onClick={() => onAdd(product)}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-white text-xs font-semibold text-slate-950 transition hover:bg-slate-200 active:scale-[0.98]"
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
                className="flex h-8 w-9 items-center justify-center rounded-md text-white hover:bg-slate-700"
              >
                <Minus size={16} />
              </button>

              <span className="text-sm font-bold text-white">{quantity}</span>

              <button
                type="button"
                onClick={() => onIncrease(product)}
                aria-label={`Increase ${product.name}`}
                className="flex h-8 w-9 items-center justify-center rounded-md text-white hover:bg-slate-700"
              >
                <Plus size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}