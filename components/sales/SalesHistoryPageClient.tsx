"use client";

import { useState } from "react";
import type { CompletedSale } from "@/app/sale/types";
import InvoiceModal from "@/components/sales/InvoiceModal";
import ReturnSaleModal from "@/components/sales/ReturnSaleModal";
import SalesHistory from "@/components/sales/SalesHistory";

export default function SalesHistoryPageClient() {
  const [invoiceSale, setInvoiceSale] = useState<CompletedSale | null>(null);
  const [returnSale, setReturnSale] = useState<CompletedSale | null>(null);

  return (
    <>
      <SalesHistory
        onReturnSale={setReturnSale}
        onViewInvoice={setInvoiceSale}
      />
      {invoiceSale && (
        <InvoiceModal
          onReturn={() => setInvoiceSale(null)}
          sale={invoiceSale}
        />
      )}
      {returnSale && (
        <ReturnSaleModal
          onClose={() => setReturnSale(null)}
          onCompleted={() => setReturnSale(null)}
          sale={returnSale}
        />
      )}
    </>
  );
}
