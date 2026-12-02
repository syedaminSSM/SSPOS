"use client";

import { Minus, Plus, X } from "lucide-react";
import type {
  CartItemType,
  CartOrderUnit,
  ProductType,
} from "../app/sale/types";

type CartItemProps = {
  item: CartItemType;
  onQuantityChange: (productId: string, quantity: number) => void;
  onPriceChange: (productId: string, price: number) => void;
  onTypeChange: (productId: string, type: ProductType) => void;
  onOrderUnitChange: (productId: string, orderUnit: CartOrderUnit) => void;
  onRemove: (productId: string) => void;
};

export default function CartItem({
  item,
  onQuantityChange,
  onPriceChange,
  onTypeChange,
  onOrderUnitChange,
  onRemove,
}: CartItemProps) {
  const lineTotal = item.quantity * item.price;
  const orderUnitLabel =
    item.orderUnit === "bulk"
      ? item.product.bulkPackType
      : item.product.packType;

  return (
    <article className="border-b border-slate-800 py-5 last:border-0">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center  w-full gap-2">
            <div className="">
              <h3 className="text-sm font-semibold text-white">
                {item.product.name}
              </h3>
              
              {item.product.hindiName && (
                <p className="mt-0.5 text-xs text-slate-500" lang="hi">
                  {item.product.hindiName}
                </p>
              )}
            </div>
           
            <div className="">
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] capitalize text-slate-300">
                {item.product.category}
              </span>
            </div>
             <p className="mt-1 text-xs text-slate-400">
                {item.product.brand} · {item.product.unit}
              </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemove(item.product.id)}
          aria-label={`Remove ${item.product.name} from cart`}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-2 focus-visible:outline-red-400"
        >
          <X aria-hidden="true" size={18} />
        </button>
      </div>
 {/* Instructions: fix it i want 4 columns on full screen and 2 columns on medium and small screen */}
      <div className="mt-4 grid gap-3 sm:grid-cols-4  md:grid-cols-2"> 
        <div>
          <label
            htmlFor={`type-${item.product.id}`}
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Price tier
          </label>
          <select
            id={`type-${item.product.id}`}
            value={item.type}
            onChange={(event) =>
              onTypeChange(item.product.id, event.target.value as ProductType)
            }
            className="h-11 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
          >
            <option value="retail">
              Retail · ₹{item.product.retailPrice.toFixed(2)}
            </option>
            <option value="wholesale">
              Wholesale · ₹{item.product.wholesalePrice.toFixed(2)}
            </option>
            <option value="delivery-wholesale">
              Delivery wholesale · ₹
              {item.product.deliveryWholesalePrice.toFixed(2)}
            </option>
            <option value="custom">Custom price</option>
          </select>
        </div>

        <div>
          <label
            htmlFor={`price-${item.product.id}`}
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Price per {orderUnitLabel} (₹)
          </label>
          <input
            id={`price-${item.product.id}`}
            type="number"
            min="0"
            step="0.01"
            value={item.price}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isFinite(value) && value >= 0) {
                onPriceChange(item.product.id, value);
              }
            }}
            className="h-11 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm font-semibold text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
          />
        </div>

        <div>
          <label
            htmlFor={`order-unit-${item.product.id}`}
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Order as
          </label>
          <select
            id={`order-unit-${item.product.id}`}
            value={item.orderUnit}
            onChange={(event) =>
              onOrderUnitChange(
                item.product.id,
                event.target.value as CartOrderUnit,
              )
            }
            className="h-11 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
          >
            <option value="pack">
              {item.product.packType} · {item.product.unit}
            </option>
            <option value="bulk">
              {item.product.bulkPackType} · {item.product.bulkPackSize} packs
            </option>
          </select>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-400">Quantity</p>
          <div className="flex h-11 items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-1">
            <button
              type="button"
              onClick={() =>
                onQuantityChange(item.product.id, item.quantity - 1)
              }
              aria-label={`Decrease ${item.product.name} quantity`}
              className="flex size-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <Minus aria-hidden="true" size={15} />
            </button>
            <span className="min-w-8 text-center text-sm font-semibold text-white">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() =>
                onQuantityChange(item.product.id, item.quantity + 1)
              }
              aria-label={`Increase ${item.product.name} quantity`}
              className="flex size-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <Plus aria-hidden="true" size={15} />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-slate-800 pt-3">
        <p className="text-xs text-slate-500">
          {item.quantity} × ₹{item.price.toFixed(2)} per {orderUnitLabel}
          {item.orderUnit === "bulk" &&
            ` · ${item.product.bulkPackSize} ${item.product.packType}s each`}
          {item.product.unitPrice && ` · ${item.product.unitPrice}`}
        </p>
        <div className="text-right">
          <p className="text-xs text-slate-500">Line total</p>
          <p className="text-lg font-bold text-white">
            ₹{lineTotal.toFixed(2)}
          </p>
        </div>
      </div>
    </article>
  );
}


//  There are few updates i want to make in this component. 1. I want to fix the grid, second add proper padding and space in all responsive screen, fix font size in small screeen (reduce the size). 2. add a customer search option on top of the head, a user can search existing customer and if there is no customer found, then user can add a new customer. 3. Add a new field for customer name and mobile number in the cart item component. 4. add a button of save to draft which allow user to save the current cart item with new updateded detil so he can re edit or add more item leter. 5. add acomplete sale button which redirect to print invoice page with share on socialmedia options ()
