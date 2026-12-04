"use client";

import { useState } from "react";
import type { CompletedSale } from "@/app/sale/types";
import InvoiceModal from "@/components/sales/InvoiceModal";
import SalesHistory from "@/components/sales/SalesHistory";

export default function SalesHistoryPageClient() {
  const [invoiceSale, setInvoiceSale] = useState<CompletedSale | null>(null);

  return (
    <>
      <SalesHistory onViewInvoice={setInvoiceSale} />
      {invoiceSale && (
        <InvoiceModal
          onReturn={() => setInvoiceSale(null)}
          sale={invoiceSale}
        />
      )}
    </>
  );
}
