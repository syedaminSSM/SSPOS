"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock3 } from "lucide-react";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type PaymentMethod = "cash" | "upi" | "card";

type CreditTransaction = {
  id: string;
  type: "sale" | "payment";
  invoiceNumber: string | null;
  amount: number;
  paymentMethod: PaymentMethod | null;
  note: string | null;
  createdAt: string;
  cashierName: string;
};

type CreditAccount = {
  customer: {
    id: string;
    name: string;
    phone: string;
    address: string | null;
  };
  totalCredit: number;
  totalSettled: number;
  balance: number;
  transactions: CreditTransaction[];
};

type CreditAccountPanelProps = {
  customerId: string;
  compact?: boolean;
  currentSaleTotal?: number;
  includedInTotal?: boolean;
  onIncludeCredit?: (balance: number | null) => void;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return value === "cash" || value === "upi" || value === "card";
}

function isCreditTransaction(value: unknown): value is CreditTransaction {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.type === "sale" || value.type === "payment") &&
    (typeof value.invoiceNumber === "string" || value.invoiceNumber === null) &&
    typeof value.amount === "number" &&
    (isPaymentMethod(value.paymentMethod) || value.paymentMethod === null) &&
    (typeof value.note === "string" || value.note === null) &&
    typeof value.createdAt === "string" &&
    typeof value.cashierName === "string"
  );
}

function isCreditAccount(value: unknown): value is CreditAccount {
  return (
    isRecord(value) &&
    isRecord(value.customer) &&
    typeof value.customer.id === "string" &&
    typeof value.customer.name === "string" &&
    typeof value.customer.phone === "string" &&
    (typeof value.customer.address === "string" ||
      value.customer.address === null) &&
    typeof value.totalCredit === "number" &&
    typeof value.totalSettled === "number" &&
    typeof value.balance === "number" &&
    Array.isArray(value.transactions) &&
    value.transactions.every(isCreditTransaction)
  );
}

function formatCurrency(value: number) {
  return `₹${value.toFixed(2)}`;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

export default function CreditAccountPanel({
  customerId,
  compact = false,
  currentSaleTotal = 0,
  includedInTotal = false,
  onIncludeCredit,
}: CreditAccountPanelProps) {
  const accountQuery = useQuery({
    queryKey: saleQueryKeys.customerCredit(customerId),
    queryFn: async ({ signal }) => {
      const payload = await requestJson(
        `/api/customers/${encodeURIComponent(customerId)}/credits`,
        { signal },
      );
      if (!isCreditAccount(payload)) {
        throw new Error("The server returned invalid customer credit details.");
      }
      return payload;
    },
    enabled: Boolean(customerId),
  });

  if (accountQuery.isPending) {
    return (
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div className="h-4 w-40 rounded bg-slate-800" />
        <div className="mt-4 h-10 w-32 rounded bg-slate-800" />
      </div>
    );
  }

  if (accountQuery.error) {
    return (
      <p
        className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        role="alert"
      >
        {accountQuery.error.message}
      </p>
    );
  }

  const account = accountQuery.data;
  if (!account) return null;

  if (compact) {
    const combinedTotal =
      currentSaleTotal + (includedInTotal ? account.balance : 0);

    return (
      <section className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-amber-200">
              Previous credit balance
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-white">
              {formatCurrency(account.balance)}
            </p>
          </div>
          {account.balance === 0 && (
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
              Settled
            </span>
          )}
        </div>

        {account.balance > 0 && onIncludeCredit && (
          <div className="mt-2">
            <button
              className={`h-9 w-full rounded-lg px-3 text-xs font-semibold transition ${
                includedInTotal
                  ? "border border-amber-500/30 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20"
                  : "bg-amber-500 text-slate-950 hover:bg-amber-400"
              }`}
              onClick={() =>
                onIncludeCredit(includedInTotal ? null : account.balance)
              }
              type="button"
            >
              {includedInTotal
                ? "Remove previous credit from total"
                : "Add previous balance to current total"}
            </button>
            {includedInTotal && (
              <p className="mt-1.5 text-[11px] text-amber-100/80">
                Combined amount due: {formatCurrency(combinedTotal)}
              </p>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="text-xs font-medium text-amber-200">Outstanding now</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">
            {formatCurrency(account.balance)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-400">Credit created</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-white">
            {formatCurrency(account.totalCredit)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-xs font-medium text-slate-400">Payments received</p>
          <p className="mt-2 text-xl font-bold tabular-nums text-emerald-300">
            {formatCurrency(account.totalSettled)}
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3.5">
          <Clock3 aria-hidden="true" className="text-blue-300" size={17} />
          <div>
            <h2 className="text-sm font-semibold text-white">
              Credit transactions
            </h2>
            <p className="text-[11px] text-slate-500">
              Unpaid invoice amounts and recorded settlements.
            </p>
          </div>
        </div>
        {account.transactions.length > 0 ? (
          <div className="divide-y divide-slate-800">
            {account.transactions.map((transaction) => (
              <article
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                key={`${transaction.type}-${transaction.id}`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-100">
                    {transaction.type === "sale"
                      ? `Credit from ${transaction.invoiceNumber}`
                      : `Payment received · ${transaction.paymentMethod?.toUpperCase()}`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(transaction.createdAt)} ·{" "}
                    {transaction.cashierName}
                  </p>
                  {transaction.note && (
                    <p className="mt-1 text-xs text-slate-400">
                      {transaction.note}
                    </p>
                  )}
                </div>
                <p
                  className={`shrink-0 text-sm font-bold tabular-nums ${
                    transaction.type === "sale"
                      ? "text-amber-300"
                      : "text-emerald-300"
                  }`}
                >
                  {transaction.type === "sale" ? "+" : "−"}
                  {formatCurrency(transaction.amount)}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-slate-500">
            No credit or settlement transactions for this customer.
          </p>
        )}
        {account.balance === 0 && (
          <p className="flex items-center justify-center gap-2 border-t border-slate-800 px-4 py-3 text-xs text-emerald-300">
            <CheckCircle2 aria-hidden="true" size={15} />
            This customer has no outstanding credit.
          </p>
        )}
      </section>
    </div>
  );
}
