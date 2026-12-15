"use client";

import { useEffect } from "react";
import { ShoppingCart } from "lucide-react";
import type {
  CartItemType,
  CartOrderUnit,
  Customer,
  DeliveryStatus,
  PaymentMethod,
  SaleDraft,
  SalePriceTier,
} from "@/app/sale/types";
import CartItem from "@/components/sales/cart/CartItem";
import CartCheckoutFooter from "@/components/sales/cart/CartCheckoutFooter";
import CartPanelHeader from "@/components/sales/cart/CartPanelHeader";
import CustomerSelector from "@/components/sales/cart/CustomerSelector";
import CreditAccountPanel from "@/components/credits/CreditAccountPanel";

type CartPanelProps = {
  open: boolean;
  items: CartItemType[];
  total: number;
  customer: Customer | null;
  activeDraftId: string | null;
  paymentMethod: PaymentMethod;
  priceTier: SalePriceTier;
  amountPaid: number;
  actionState: "idle" | "saving-draft" | "completing";
  actionError: string;
  actionNotice: string;
  includePreviousCredit: boolean;
  previousCreditBalance: number;
  currentSaleTotal: number;
  onCustomerChange: (customer: Customer | null) => void;
  onPreviousCreditChange: (balance: number | null) => void;
  onLoadDraft: (draft: SaleDraft) => void;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  onAmountPaidChange: (amount: number) => void;
  onSaveDraft: () => void;
  onSaveAsNewDraft: () => void;
  onCompleteSale: () => void;
  onClose: () => void;
  onNewSale: () => void;
  onQuantityChange: (productId: string, quantity: number) => void;
  onPriceChange: (productId: string, price: number) => void;
  onOrderUnitChange: (
    productId: string,
    orderUnit: CartOrderUnit,
  ) => void;
  onDeliveryStatusChange: (
    productId: string,
    status: DeliveryStatus,
  ) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
};

export default function CartPanel({
  open,
  items,
  total,
  customer,
  activeDraftId,
  paymentMethod,
  priceTier,
  amountPaid,
  actionState,
  actionError,
  actionNotice,
  includePreviousCredit,
  previousCreditBalance,
  currentSaleTotal,
  onCustomerChange,
  onPreviousCreditChange,
  onLoadDraft,
  onPaymentMethodChange,
  onAmountPaidChange,
  onSaveDraft,
  onSaveAsNewDraft,
  onCompleteSale,
  onClose,
  onNewSale,
  onQuantityChange,
  onPriceChange,
  onOrderUnitChange,
  onDeliveryStatusChange,
  onRemove,
  onClear,
}: CartPanelProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const itemCount = items.reduce((count, item) => count + item.quantity, 0);
  const isBusy = actionState !== "idle";

  return (
    <>
      {open && (
        <button
          aria-label="Close cart"
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm md:hidden"
          onClick={onClose}
          type="button"
        />
      )}

      <aside
        aria-labelledby="cart-title"
        aria-modal={open ? true : undefined}
        className={`z-[80] flex min-h-0 flex-col overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl ${
          open
            ? "fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] h-[calc(100dvh-5rem-env(safe-area-inset-bottom))] max-h-[calc(100dvh-5rem-env(safe-area-inset-bottom))] rounded-t-2xl"
            : "hidden"
        } md:relative md:inset-auto md:bottom-auto md:z-auto md:flex md:h-full md:max-h-full md:min-h-0 md:w-full md:rounded-2xl`}
        id="sale-cart-panel"
        role={open ? "dialog" : "region"}
      >
        <CartPanelHeader
          activeDraftId={activeDraftId}
          busy={isBusy}
          hasItems={items.length > 0}
          itemCount={itemCount}
          onClear={onClear}
          onClose={onClose}
          onLoadDraft={onLoadDraft}
          onNewSale={onNewSale}
          priceTier={priceTier}
          productCount={items.length}
        />

        <div className="shrink-0 border-b border-slate-800 bg-slate-950 px-3 py-3 sm:px-4">
          <CustomerSelector customer={customer} onChange={onCustomerChange} />
        </div>

        {/* Checkout follows the cart lines in one scroll area to maximize item space. */}
        <div className="panel-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="px-3 py-3 sm:px-4">
            {items.length === 0 ? (
              <div className="flex min-h-56 flex-col items-center justify-center text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-slate-900">
                  <ShoppingCart
                    aria-hidden="true"
                    className="text-slate-600"
                    size={26}
                  />
                </span>
                <p className="mt-4 text-sm font-semibold text-white">
                  Your cart is empty
                </p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                  Select products from the catalog to start a sale.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {items.map((item) => (
                  <CartItem
                    item={item}
                    key={item.product.id}
                    onOrderUnitChange={onOrderUnitChange}
                    onDeliveryStatusChange={onDeliveryStatusChange}
                    onPriceChange={onPriceChange}
                    onQuantityChange={onQuantityChange}
                    onRemove={onRemove}
                  />
                ))}
              </div>
            )}
          </div>

          {customer && (
            <div className="px-3 pb-3 sm:px-4">
              <CreditAccountPanel
                compact
                currentSaleTotal={currentSaleTotal}
                customerId={customer.id}
                includedInTotal={includePreviousCredit}
                onIncludeCredit={onPreviousCreditChange}
              />
            </div>
          )}

          <CartCheckoutFooter
            actionError={actionError}
            actionNotice={actionNotice}
            actionState={actionState}
            activeDraftId={activeDraftId}
            amountPaid={amountPaid}
            lineCount={items.length}
            onAmountPaidChange={onAmountPaidChange}
            onCompleteSale={onCompleteSale}
            onPaymentMethodChange={onPaymentMethodChange}
            onSaveAsNewDraft={onSaveAsNewDraft}
            onSaveDraft={onSaveDraft}
            paymentMethod={paymentMethod}
            currentSaleTotal={currentSaleTotal}
            previousCreditBalance={previousCreditBalance}
            previousCreditIncluded={includePreviousCredit}
            total={total}
          />
        </div>
      </aside>
    </>
  );
}
