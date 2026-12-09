"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, UserRound, WalletCards } from "lucide-react";
import CreditAccountPanel from "@/components/credits/CreditAccountPanel";
import CreditSettlementModal, {
  type CreditCustomerSummary,
} from "@/components/credits/CreditSettlementModal";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type CreditCustomerList = {
  summary: {
    customerCount: number;
    customersWithCredit: number;
    outstandingBalance: number;
  };
  customers: CreditCustomerSummary[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCreditCustomer(value: unknown): value is CreditCustomerSummary {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.phone === "string" &&
    (typeof value.address === "string" || value.address === null) &&
    typeof value.balance === "number"
  );
}

function isCreditCustomerList(value: unknown): value is CreditCustomerList {
  return (
    isRecord(value) &&
    isRecord(value.summary) &&
    typeof value.summary.customerCount === "number" &&
    typeof value.summary.customersWithCredit === "number" &&
    typeof value.summary.outstandingBalance === "number" &&
    Array.isArray(value.customers) &&
    value.customers.every(isCreditCustomer)
  );
}

function formatCurrency(value: number) {
  return `₹${value.toFixed(2)}`;
}

export default function CreditHistoryPageClient() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    null,
  );
  const [settlementOpen, setSettlementOpen] = useState(false);

  const customersQuery = useQuery({
    queryKey: saleQueryKeys.customerCredits,
    queryFn: async ({ signal }) => {
      const payload = await requestJson("/api/customers/credits", { signal });
      if (!isCreditCustomerList(payload)) {
        throw new Error("The server returned invalid customer credit accounts.");
      }
      return payload;
    },
  });
  const customers = customersQuery.data?.customers ?? [];
  const selectedCustomer =
    customers.find((customer) => customer.id === selectedCustomerId) ?? null;
  const query = search.trim().toLocaleLowerCase();
  const filteredCustomers = customers.filter((customer) => {
    if (!query) return true;
    return (
      customer.name.toLocaleLowerCase().includes(query) ||
      customer.phone.includes(query)
    );
  });

  async function handleSettled(customerId: string) {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: saleQueryKeys.customerCredits }),
      queryClient.invalidateQueries({
        queryKey: saleQueryKeys.customerCredit(customerId),
      }),
    ]);
  }

  const summary = customersQuery.data?.summary;

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <WalletCards
              aria-hidden="true"
              className="text-blue-300"
              size={20}
            />
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
              Customer accounts
            </p>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Credit history
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-400">
            Review customer balances and every credit or settlement transaction.
          </p>
        </div>
        <button
          className="h-10 rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          disabled={!customers.some((customer) => customer.balance > 0)}
          onClick={() => setSettlementOpen(true)}
          type="button"
        >
          Settle credit
        </button>
      </header>

      {summary && (
        <section className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
            <p className="text-xs font-medium text-amber-200">
              Total outstanding credit
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-white">
              {formatCurrency(summary.outstandingBalance)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs font-medium text-slate-400">
              Customers with credit
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-white">
              {summary.customersWithCredit}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs font-medium text-slate-400">
              Customer accounts
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-white">
              {summary.customerCount}
            </p>
          </div>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-4">
          <div>
            <h2 className="font-semibold text-white">Customer balances</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Select an account to see its complete transaction history.
            </p>
          </div>
          <label className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              size={16}
            />
            <input
              className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or phone"
              value={search}
            />
          </label>
        </div>

        {customersQuery.isPending ? (
          <div className="animate-pulse space-y-3 p-4">
            <div className="h-12 rounded-lg bg-slate-800" />
            <div className="h-12 rounded-lg bg-slate-800" />
            <div className="h-12 rounded-lg bg-slate-800" />
          </div>
        ) : customersQuery.error ? (
          <p className="p-4 text-sm text-rose-300" role="alert">
            {customersQuery.error.message}
          </p>
        ) : filteredCustomers.length > 0 ? (
          <div className="divide-y divide-slate-800">
            {filteredCustomers.map((customer) => (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                  selectedCustomerId === customer.id ? "bg-blue-500/5" : ""
                }`}
                key={customer.id}
              >
                <button
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  onClick={() => setSelectedCustomerId(customer.id)}
                  type="button"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-400">
                    <UserRound aria-hidden="true" size={16} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-white">
                      {customer.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      {customer.phone}
                    </span>
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wide text-slate-500">
                      Outstanding
                    </p>
                    <p
                      className={`text-sm font-bold tabular-nums ${
                        customer.balance > 0
                          ? "text-amber-300"
                          : "text-emerald-300"
                      }`}
                    >
                      {formatCurrency(customer.balance)}
                    </p>
                  </div>
                  <button
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                    onClick={() => setSelectedCustomerId(customer.id)}
                    type="button"
                  >
                    History
                  </button>
                  {customer.balance > 0 && (
                    <button
                      className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                      onClick={() => {
                        setSelectedCustomerId(customer.id);
                        setSettlementOpen(true);
                      }}
                      type="button"
                    >
                      Settle
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            {customers.length === 0
              ? "No customer accounts found yet."
              : "No customers match your search."}
          </p>
        )}
      </section>

      {selectedCustomer && (
        <section className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                {selectedCustomer.name}
              </h2>
              <p className="text-xs text-slate-400">
                {selectedCustomer.phone}
                {selectedCustomer.address
                  ? ` · ${selectedCustomer.address}`
                  : ""}
              </p>
            </div>
            {selectedCustomer.balance > 0 && (
              <button
                className="h-9 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400"
                onClick={() => setSettlementOpen(true)}
                type="button"
              >
                Settle this account
              </button>
            )}
          </div>
          <CreditAccountPanel customerId={selectedCustomer.id} />
        </section>
      )}

      <CreditSettlementModal
        customers={customers}
        onClose={() => setSettlementOpen(false)}
        onSettled={handleSettled}
        open={settlementOpen}
      />
    </main>
  );
}
