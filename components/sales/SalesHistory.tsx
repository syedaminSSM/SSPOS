"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  FilterX,
  History,
  Search,
} from "lucide-react";
import type {
  CompletedSale,
  PaymentMethod,
  SalePriceTier,
} from "@/app/sale/types";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type SalesHistoryProps = {
  onViewInvoice: (sale: CompletedSale) => void;
  onReturnSale: (sale: CompletedSale) => void;
};

type CustomerOption = {
  id: string;
  name: string;
  phone: string;
};

type CashierOption = {
  id: string;
  name: string;
};

type Filters = {
  search: string;
  customerId: string;
  cashierId: string;
  priceTier: SalePriceTier | "";
  paymentMethod: PaymentMethod | "";
  dateFrom: string;
  dateTo: string;
};

const initialFilters: Filters = {
  search: "",
  customerId: "",
  cashierId: "",
  priceTier: "",
  paymentMethod: "",
  dateFrom: "",
  dateTo: "",
};

const tierOptions: { value: SalePriceTier; label: string }[] = [
  { value: "retail", label: "Retail" },
  { value: "wholesale", label: "Wholesale" },
  { value: "delivery-wholesale", label: "Delivery wholesale" },
];

const paymentOptions: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "credit", label: "Credit / due" },
];

const pageSize = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCustomerOption(value: unknown): value is CustomerOption {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.phone === "string"
  );
}

function isCashierOption(value: unknown): value is CashierOption {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string"
  );
}

export function isCompletedSale(value: unknown): value is CompletedSale {
  if (!isRecord(value)) return false;
  const isTier =
    value.pricingTier === "retail" ||
    value.pricingTier === "wholesale" ||
    value.pricingTier === "delivery-wholesale";
  const isPaymentMethod =
    value.paymentMethod === "cash" ||
    value.paymentMethod === "upi" ||
    value.paymentMethod === "card" ||
    value.paymentMethod === "credit";
  const hasValidItems =
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        isRecord(item) &&
        typeof item.quantity === "number" &&
        typeof item.price === "number" &&
        (item.type === "retail" ||
          item.type === "wholesale" ||
          item.type === "delivery-wholesale" ||
          item.type === "custom") &&
        (item.orderUnit === "pack" || item.orderUnit === "bulk") &&
        isRecord(item.product) &&
        typeof item.product.id === "string" &&
        typeof item.product.name === "string" &&
        typeof item.product.mrp === "number",
    );
  const hasValidCustomer =
    value.customer === null ||
    (isRecord(value.customer) &&
      typeof value.customer.id === "string" &&
      typeof value.customer.name === "string" &&
      typeof value.customer.phone === "string" &&
      (typeof value.customer.email === "string" ||
        value.customer.email === null) &&
      (typeof value.customer.address === "string" ||
        value.customer.address === null));
  const hasValidCashier =
    isRecord(value.cashier) &&
    typeof value.cashier.id === "string" &&
    typeof value.cashier.name === "string";

  return (
    typeof value.id === "string" &&
    typeof value.invoiceNumber === "string" &&
    typeof value.createdAt === "string" &&
    hasValidCashier &&
    isTier &&
    isPaymentMethod &&
    typeof value.total === "number" &&
    typeof value.amountPaid === "number" &&
    typeof value.credit === "number" &&
    hasValidItems &&
    hasValidCustomer
  );
}

export default function SalesHistory({
  onViewInvoice,
  onReturnSale,
}: SalesHistoryProps) {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const filtersQuery = useQuery({
    queryKey: saleQueryKeys.historyFilters,
    queryFn: async ({ signal }) => {
      const payload = await requestJson("/api/sales/filters", { signal });
      if (
        !isRecord(payload) ||
        !Array.isArray(payload.customers) ||
        !payload.customers.every(isCustomerOption) ||
        !Array.isArray(payload.cashiers) ||
        !payload.cashiers.every(isCashierOption) ||
        typeof payload.canFilterCashier !== "boolean"
      ) {
        throw new Error("The server returned invalid filter options.");
      }
      return {
        customers: payload.customers,
        cashiers: payload.cashiers,
        canFilterCashier: payload.canFilterCashier,
      };
    },
  });
  const queryState = JSON.stringify({ filters, page });
  const salesQuery = useQuery({
    queryKey: saleQueryKeys.history(queryState),
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams({ page: String(page) });
      for (const [key, value] of Object.entries(filters)) {
        if (value) query.set(key, value);
      }
      const payload = await requestJson(`/api/sales?${query}`, { signal });
      if (
        !isRecord(payload) ||
        !Array.isArray(payload.sales) ||
        !payload.sales.every(isCompletedSale) ||
        typeof payload.totalCount !== "number"
      ) {
        throw new Error("The server returned invalid sales history.");
      }
      return {
        sales: payload.sales,
        totalCount: payload.totalCount,
      };
    },
  });
  const customers = filtersQuery.data?.customers ?? [];
  const cashiers = filtersQuery.data?.cashiers ?? [];
  const canFilterCashier = filtersQuery.data?.canFilterCashier ?? false;
  const sales = salesQuery.data?.sales ?? [];
  const totalCount = salesQuery.data?.totalCount ?? 0;
  const loadingOptions = filtersQuery.isPending;
  const loading = salesQuery.isPending || salesQuery.isFetching;
  const optionsError = filtersQuery.error?.message ?? "";
  const error = salesQuery.error?.message ?? "";

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const activeFilterCount = useMemo(
    () => Object.values(filters).filter(Boolean).length,
    [filters],
  );

  function updateFilter<Key extends keyof Filters>(
    key: Key,
    value: Filters[Key],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  function clearFilters() {
    setFilters(initialFilters);
    setPage(1);
  }

  const inputClass =
    "mt-1.5 h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400";
  const labelClass = "text-xs font-medium text-slate-400";

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8">
      <header className="mb-6">
        <div className="flex items-center gap-2">
          <History aria-hidden="true" className="text-blue-300" size={20} />
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
            Sales workspace
          </p>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Sales history
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Search completed sales, apply filters, and reopen any receipt.
        </p>
      </header>

      <section
        aria-label="Filter sales"
        className="mb-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">Filters</h2>
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={activeFilterCount === 0}
            onClick={clearFilters}
            type="button"
          >
            <FilterX aria-hidden="true" size={14} />
            Clear filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
        </div>

        <label className={`${labelClass} block`}>
          Search invoice, customer name, or phone
          <span className="relative block">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              size={16}
            />
            <input
              className={`${inputClass} pl-9`}
              onChange={(event) => updateFilter("search", event.target.value)}
              placeholder="Search sales..."
              type="search"
              value={filters.search}
            />
          </span>
        </label>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <label className={labelClass}>
            Customer
            <select
              className={inputClass}
              disabled={loadingOptions}
              onChange={(event) => updateFilter("customerId", event.target.value)}
              value={filters.customerId}
            >
              <option value="">All customers</option>
              {customers.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}{option.phone ? ` · ${option.phone}` : ""}
                </option>
              ))}
            </select>
          </label>

          {canFilterCashier && (
            <label className={labelClass}>
              Cashier
              <select
                className={inputClass}
                onChange={(event) => updateFilter("cashierId", event.target.value)}
                value={filters.cashierId}
              >
                <option value="">All cashiers</option>
                {cashiers.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className={labelClass}>
            Price tier
            <select
              className={inputClass}
              onChange={(event) =>
                updateFilter(
                  "priceTier",
                  tierOptions.find((option) => option.value === event.target.value)
                    ?.value ?? "",
                )
              }
              value={filters.priceTier}
            >
              <option value="">All price tiers</option>
              {tierOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            Payment method
            <select
              className={inputClass}
              onChange={(event) =>
                updateFilter(
                  "paymentMethod",
                  paymentOptions.find((option) => option.value === event.target.value)
                    ?.value ?? "",
                )
              }
              value={filters.paymentMethod}
            >
              <option value="">All methods</option>
              {paymentOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            From date
            <input
              className={inputClass}
              max={filters.dateTo || undefined}
              onChange={(event) => updateFilter("dateFrom", event.target.value)}
              type="date"
              value={filters.dateFrom}
            />
          </label>

          <label className={labelClass}>
            To date
            <input
              className={inputClass}
              min={filters.dateFrom || undefined}
              onChange={(event) => updateFilter("dateTo", event.target.value)}
              type="date"
              value={filters.dateTo}
            />
          </label>
        </div>
        {optionsError && (
          <p className="mt-3 text-xs text-rose-300" role="alert">
            {optionsError}
          </p>
        )}
      </section>

      <section
        aria-label="Completed sales"
        className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 sm:px-5">
          <p className="text-sm font-semibold text-white">Completed sales</p>
          <p className="text-xs text-slate-500">
            {loading ? "Updating…" : `${totalCount} ${totalCount === 1 ? "sale" : "sales"}`}
          </p>
        </div>

        {error ? (
          <p className="px-4 py-8 text-sm text-rose-300 sm:px-5" role="alert">
            {error}
          </p>
        ) : loading ? (
          <p className="px-4 py-8 text-sm text-slate-500 sm:px-5">
            Loading sales history…
          </p>
        ) : sales.length === 0 ? (
          <p className="px-4 py-8 text-sm text-slate-500 sm:px-5">
            No completed sales match these filters.
          </p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {sales.map((sale) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                key={sale.id}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {sale.invoiceNumber} · {sale.customer?.name ?? "Walk-in customer"}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(sale.createdAt).toLocaleString()} · Cashier:{" "}
                    {sale.cashier.name}
                  </p>
                  <p className="mt-0.5 text-xs capitalize text-slate-500">
                    {sale.pricingTier.replace("-", " ")} ·{" "}
                    {sale.paymentMethod.toUpperCase()} · {sale.items.length}{" "}
                    {sale.items.length === 1 ? "product" : "products"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="text-sm font-bold text-white">
                      ₹{sale.total.toFixed(2)}
                    </p>
                    {sale.credit > 0 && (
                      <p className="text-[11px] text-amber-300">
                        Due ₹{sale.credit.toFixed(2)}
                      </p>
                    )}
                  </div>
                  <button
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-500/30 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-500/10"
                    onClick={() => onReturnSale(sale)}
                    type="button"
                  >
                    Return
                  </button>
                  <button
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    onClick={() => onViewInvoice(sale)}
                    type="button"
                  >
                    <FileText aria-hidden="true" size={14} />
                    Invoice
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <footer className="flex items-center justify-between border-t border-slate-800 px-4 py-3 sm:px-5">
          <p className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              aria-label="Previous page"
              className="flex size-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              type="button"
            >
              <ChevronLeft aria-hidden="true" size={17} />
            </button>
            <button
              aria-label="Next page"
              className="flex size-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              type="button"
            >
              <ChevronRight aria-hidden="true" size={17} />
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}
