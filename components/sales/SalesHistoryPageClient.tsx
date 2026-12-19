"use client";

import { useState } from "react";
import type { CompletedSale } from "@/app/sale/types";
import InvoiceModal from "@/components/sales/InvoiceModal";
import ReturnReceiptModal from "@/components/sales/ReturnReceiptModal";
import ReturnSaleModal from "@/components/sales/ReturnSaleModal";
import type { ReturnReceiptData } from "@/components/sales/return-types";
import SalesHistory from "@/components/sales/SalesHistory";

export default function SalesHistoryPageClient() {
  const [invoiceSale, setInvoiceSale] = useState<CompletedSale | null>(null);
  const [returnSale, setReturnSale] = useState<CompletedSale | null>(null);
  const [returnReceipt, setReturnReceipt] = useState<ReturnReceiptData | null>(
    null,
  );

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
          onCompleted={(receipt) => {
            setReturnSale(null);
            setReturnReceipt(receipt);
          }}
          sale={returnSale}
        />
      )}
      {returnReceipt && (
        <ReturnReceiptModal
          onClose={() => setReturnReceipt(null)}
          onViewOriginalInvoice={() => {
            setInvoiceSale(returnReceipt.sale);
            setReturnReceipt(null);
          }}
          receipt={returnReceipt}
        />
      )}
    </>
  );
}
