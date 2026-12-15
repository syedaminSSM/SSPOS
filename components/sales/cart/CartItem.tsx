"use client";

import { useEffect, useRef } from "react";
import { Check, CheckCheck, Circle, Minus, Plus, X } from "lucide-react";
import type {
  CartItemType,
  CartOrderUnit,
  DeliveryStatus,
} from "@/app/sale/types";

type CartItemProps = {
  item: CartItemType;
  onQuantityChange: (productId: string, quantity: number) => void;
  onPriceChange: (productId: string, price: number) => void;
  onOrderUnitChange: (productId: string, orderUnit: CartOrderUnit) => void;
  onDeliveryStatusChange: (
    productId: string,
    status: DeliveryStatus,
  ) => void;
  onRemove: (productId: string) => void;
};

export default function CartItem({
  item,
  onQuantityChange,
  onPriceChange,
  onOrderUnitChange,
  onDeliveryStatusChange,
  onRemove,
}: CartItemProps) {
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggered = useRef(false);
  const lineTotal = item.quantity * item.price;
  const deliveryStatus = item.deliveryStatus ?? "unchecked";
  const orderUnitLabel =
    item.orderUnit === "bulk"
      ? item.product.bulkPackType
      : item.product.packType;

  useEffect(
    () => () => {
      if (pressTimer.current) clearTimeout(pressTimer.current);
    },
    [],
  );

  function clearPressTimer() {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  }

  function advanceDeliveryStatus() {
    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return;
    }
    if (deliveryStatus === "unchecked") {
      onDeliveryStatusChange(item.product.id, "ready");
    } else if (deliveryStatus === "ready") {
      onDeliveryStatusChange(item.product.id, "delivered");
    }
  }

  function startLongPress() {
    clearPressTimer();
    longPressTriggered.current = false;
    pressTimer.current = setTimeout(() => {
      longPressTriggered.current = true;
      onDeliveryStatusChange(item.product.id, "unchecked");
      pressTimer.current = null;
    }, 650);
  }

  return (
    <article className="border-b border-slate-800 py-4 last:border-0 sm:py-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold leading-5 text-white sm:text-base">
              {item.product.name}
            </h3>
            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] capitalize text-slate-300">
              {item.product.category}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">
            {item.product.brand} · {item.product.unit}
          </p>
          {item.product.hindiName && (
            <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs" lang="hi">
              {item.product.hindiName}
            </p>
          )}
          <button
            aria-label={`Delivery status for ${item.product.name}: ${deliveryStatus}. Tap to advance; press and hold to reset.`}
            className={`mt-2 inline-flex min-h-11 touch-manipulation select-none items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-[0.98] ${
              deliveryStatus === "delivered"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : deliveryStatus === "ready"
                  ? "border-blue-500/30 bg-blue-500/10 text-blue-200"
                  : "border-slate-700 bg-slate-900 text-slate-400"
            }`}
            onClick={advanceDeliveryStatus}
            onContextMenu={(event) => event.preventDefault()}
            onPointerCancel={() => {
              clearPressTimer();
              longPressTriggered.current = false;
            }}
            onPointerDown={(event) => {
              if (event.button === 0) startLongPress();
            }}
            onPointerLeave={clearPressTimer}
            onPointerUp={clearPressTimer}
            title="Tap: unchecked → ready → delivered. Press and hold to reset."
            type="button"
          >
            {deliveryStatus === "delivered" ? (
              <CheckCheck aria-hidden="true" size={16} />
            ) : deliveryStatus === "ready" ? (
              <Check aria-hidden="true" size={16} />
            ) : (
              <Circle aria-hidden="true" size={16} />
            )}
            {deliveryStatus === "delivered"
              ? "Delivered"
              : deliveryStatus === "ready"
                ? "Ready to deliver"
                : "Not checked"}
            <span className="font-normal opacity-70">· hold to reset</span>
          </button>
        </div>

        <button
          aria-label={`Remove ${item.product.name} from cart`}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-2 focus-visible:outline-red-400 sm:size-10"
          onClick={() => onRemove(item.product.id)}
          type="button"
        >
          <X aria-hidden="true" size={17} />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
        <label className="text-[11px] font-medium text-slate-400 sm:text-xs">
          Price / {orderUnitLabel}
          <span className="relative mt-1 block">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
              ₹
            </span>
            <input
              aria-label={`Price per ${orderUnitLabel} for ${item.product.name}`}
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 pl-7 pr-2 text-sm font-semibold text-white outline-none focus:border-blue-400 sm:h-11"
              min="0"
              onChange={(event) => {
                const price = Number(event.target.value);
                if (Number.isFinite(price) && price >= 0) {
                  onPriceChange(item.product.id, price);
                }
              }}
              step="0.01"
              type="number"
              value={item.price}
            />
          </span>
        </label>

        <label className="text-[11px] font-medium text-slate-400 sm:text-xs">
          Order as
          <select
            className="mt-1 h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 text-xs text-white outline-none focus:border-blue-400 sm:h-11 sm:px-3 sm:text-sm"
            onChange={(event) =>
              onOrderUnitChange(
                item.product.id,
                event.target.value as CartOrderUnit,
              )
            }
            value={item.orderUnit}
          >
            <option value="pack">
              {item.product.packType} · {item.product.unit}
            </option>
            <option value="bulk">
              {item.product.bulkPackType} · {item.product.bulkPackSize} packs
            </option>
          </select>
        </label>

        <div>
          <p className="mb-1 text-[11px] font-medium text-slate-400 sm:text-xs">
            Quantity
          </p>
          <div className="flex h-10 items-center justify-between rounded-lg border border-slate-700 bg-slate-900 px-1 sm:h-11">
            <button
              aria-label={`Decrease ${item.product.name} quantity`}
              className="flex size-8 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
              onClick={() =>
                onQuantityChange(item.product.id, item.quantity - 1)
              }
              type="button"
            >
              <Minus aria-hidden="true" size={14} />
            </button>
            <span className="min-w-7 text-center text-sm font-semibold text-white">
              {item.quantity}
            </span>
            <button
              aria-label={`Increase ${item.product.name} quantity`}
              className="flex size-8 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
              onClick={() =>
                onQuantityChange(item.product.id, item.quantity + 1)
              }
              type="button"
            >
              <Plus aria-hidden="true" size={14} />
            </button>
          </div>
        </div>

        <div className="flex items-end justify-between rounded-lg bg-slate-900/70 px-3 py-2 lg:block lg:bg-transparent lg:px-0 lg:py-0 lg:text-right">
          <p className="text-[11px] text-slate-500 sm:text-xs">Line total</p>
          <p className="text-sm font-bold text-white sm:text-base">
            ₹{lineTotal.toFixed(2)}
          </p>
        </div>
      </div>
      <p className="mt-2 text-[10px] text-slate-500 sm:text-[11px]">
        {item.quantity} × ₹{item.price.toFixed(2)} per {orderUnitLabel}
        {item.orderUnit === "bulk" &&
          ` · ${item.product.bulkPackSize} ${item.product.packType} packs per ${item.product.bulkPackType}`}
      </p>
    </article>
  );
}
