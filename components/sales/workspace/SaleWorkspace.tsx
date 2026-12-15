"use client";

import { useSaleWorkspace } from "@/components/sales/workspace/useSaleWorkspace";
import CartPanel from "@/components/sales/cart/CartPanel";
import FloatingCartButton from "@/components/sales/catalog/FloatingCartButton";
import SaleHeader from "@/components/sales/catalog/SaleHeader";
import InvoiceModal from "@/components/sales/InvoiceModal";
import PriceTierDialog from "@/components/sales/workspace/PriceTierDialog";
import ProductCatalog from "@/components/sales/workspace/ProductCatalog";

type SaleWorkspaceProps = {
  userId: string;
  userName: string;
};

export default function SaleWorkspace({
  userId,
  userName,
}: SaleWorkspaceProps) {
  const sale = useSaleWorkspace(userId);

  if (sale.saleOwner !== userId) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 text-center text-sm text-slate-400 sm:px-6 lg:px-8">
        Loading your sale…
      </main>
    );
  }

  return (
    <main className="mx-auto flex max-w-7xl flex-col px-3 pb-3 sm:px-6 lg:px-8 md:h-full md:min-h-0 md:overflow-hidden md:pb-2">
      <div className="shrink-0 pt-1">
        <SaleHeader userName={sale.currentUser?.name ?? userName} />
      </div>
      {sale.catalogError && (
        <p
          className="mb-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200"
          role="alert"
        >
          Unable to load the product catalog: {sale.catalogError}
        </p>
      )}

      {/* Desktop uses two fixed panes; mobile keeps catalog and page scrolling natural. */}
      <div
        inert={sale.actionState !== "idle"}
        className="flex flex-col gap-5 md:grid md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)] md:gap-5 md:overflow-hidden xl:gap-6"
      >
        <ProductCatalog
          cart={sale.cart}
          categories={sale.categories}
          onCategoryChange={sale.setSelectedCategory}
          onOpenCart={() => sale.setCartOpen(true)}
          onPriceTierChange={sale.cart.changePriceTier}
          onSearchChange={sale.setSearch}
          priceTier={sale.cart.priceTier}
          products={sale.filteredProducts}
          search={sale.search}
          selectedCategory={sale.selectedCategory}
          totalProductCount={sale.productCount}
        />

        <div className="contents md:relative md:block md:h-full md:min-h-0 md:min-w-0 md:overflow-hidden">
          <CartPanel
            actionError={sale.actionError}
            actionNotice={sale.actionNotice}
            actionState={sale.actionState}
            activeDraftId={sale.activeDraftId}
            amountPaid={sale.paidNow}
            customer={sale.customer}
            currentSaleTotal={sale.cart.total}
            includePreviousCredit={sale.includePreviousCredit}
            items={sale.cart.items}
            onAmountPaidChange={sale.setAmountPaid}
            onPreviousCreditChange={sale.changePreviousCreditInclusion}
            onClear={() => {
              sale.cart.clear();
              sale.setAmountPaid(null);
            }}
            onClose={() => sale.setCartOpen(false)}
            onCompleteSale={sale.requestCompleteSale}
            onCustomerChange={sale.setCustomer}
            onLoadDraft={sale.loadDraft}
            onNewSale={sale.startNewSale}
            onOrderUnitChange={sale.cart.changeOrderUnit}
            onDeliveryStatusChange={sale.cart.setDeliveryStatus}
            onPaymentMethodChange={sale.setPaymentMethod}
            onPriceChange={sale.cart.changePrice}
            onQuantityChange={sale.cart.changeQuantity}
            onRemove={sale.cart.removeProduct}
            onSaveAsNewDraft={() => sale.requestSaveDraft(true)}
            onSaveDraft={() => sale.requestSaveDraft()}
            open={sale.cartOpen}
            paymentMethod={sale.paymentMethod}
            priceTier={sale.cart.priceTier}
            previousCreditBalance={sale.previousCreditBalance}
            total={sale.totalDue}
          />
        </div>
      </div>

      <FloatingCartButton
        itemCount={sale.cart.itemCount}
        onClick={() => sale.setCartOpen((open) => !open)}
        open={sale.cartOpen}
        total={sale.cart.total}
      />

      <PriceTierDialog
        action={sale.tierPromptAction}
        onCancel={() => sale.setTierPromptAction(null)}
        onChoose={sale.chooseTier}
      />

      {sale.invoiceSale && (
        <InvoiceModal
          onReturn={() => sale.setInvoiceSale(null)}
          sale={sale.invoiceSale}
        />
      )}
    </main>
  );
}
