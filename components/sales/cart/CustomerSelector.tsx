"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Plus, Search, UserRound, X } from "lucide-react";
import type { Customer } from "@/app/sale/types";
import AddCustomerModal from "@/components/customers/AddCustomerModal";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type CustomerSelectorProps = {
  customer: Customer | null;
  onChange: (customer: Customer | null) => void;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCustomer(value: unknown): value is Customer {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.phone === "string" &&
    (typeof value.email === "string" || value.email === null) &&
    (typeof value.address === "string" || value.address === null)
  );
}

export default function CustomerSelector({
  customer,
  onChange,
}: CustomerSelectorProps) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      250,
    );
    return () => window.clearTimeout(timeout);
  }, [search]);

  const customerQuery = useQuery({
    queryKey: saleQueryKeys.customerSearch(debouncedSearch.toLowerCase()),
    enabled: !customer && !createModalOpen && debouncedSearch.length >= 2,
    queryFn: async ({ signal }) => {
      const payload = await requestJson(
        `/api/customers?q=${encodeURIComponent(debouncedSearch)}`,
        { signal },
      );
      if (
        !isRecord(payload) ||
        !Array.isArray(payload.customers) ||
        !payload.customers.every(isCustomer)
      ) {
        throw new Error("The server returned invalid customer results.");
      }
      return payload.customers;
    },
  });
  const results = customerQuery.data ?? [];
  const searching =
    debouncedSearch !== search.trim() || customerQuery.isFetching;

  function chooseCustomer(selected: Customer) {
    onChange(selected);
    setSearch("");
    setCreateModalOpen(false);
  }

  return (
    <section
      aria-labelledby="customer-heading"
      className="border-b border-slate-800 px-4 py-4 sm:px-6"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300">
            <UserRound aria-hidden="true" size={16} />
          </span>
          <div>
            <h3
              className="text-sm font-semibold text-white"
              id="customer-heading"
            >
              Customer
            </h3>
            <p className="text-[11px] text-slate-500">
              Attach details or use walk-in
            </p>
          </div>
        </div>
        {customer && (
          <button
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-white"
            onClick={() => onChange(null)}
            type="button"
          >
            <X aria-hidden="true" size={14} />
            Remove
          </button>
        )}
      </div>

      {customer ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-500/20 bg-blue-500/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">
              {customer.name}
            </p>
            <p className="text-xs text-slate-400">{customer.phone}</p>
          </div>
          <Check
            aria-label="Customer selected"
            className="shrink-0 text-blue-300"
            size={18}
          />
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <label className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                size={16}
              />
              <input
                aria-controls="customer-results"
                aria-expanded={search.trim().length >= 2}
                autoComplete="off"
                className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 pl-9 pr-9 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Find by name or phone"
                role="combobox"
                value={search}
              />
              {search && (
                <button
                  aria-label="Clear customer search"
                  className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-800 hover:text-white"
                  onClick={() => setSearch("")}
                  type="button"
                >
                  <X aria-hidden="true" size={14} />
                </button>
              )}
            </label>
            <button
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white"
              onClick={() => setCreateModalOpen(true)}
              type="button"
            >
              <Plus aria-hidden="true" size={15} />
              <span className="hidden sm:inline">New customer</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>

          {!customer && search.trim().length >= 2 && (
            <div
              aria-label="Customer search results"
              className="mt-2 overflow-hidden rounded-lg border border-slate-800 bg-slate-900"
              id="customer-results"
              role="listbox"
            >
              {searching && (
                <p className="px-3 py-2 text-xs text-slate-500">
                  Searching customers…
                </p>
              )}
              {results.map((result) => (
                <button
                  aria-selected={false}
                  className="flex w-full items-center justify-between gap-2 border-b border-slate-800 px-3 py-2 text-left last:border-0 hover:bg-slate-800"
                  key={result.id}
                  onClick={() => chooseCustomer(result)}
                  role="option"
                  type="button"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-white">
                      {result.name}
                    </span>
                    <span className="text-xs text-slate-500">
                      {result.phone}
                    </span>
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className="-rotate-90 text-slate-500"
                    size={16}
                  />
                </button>
              ))}
              {customerQuery.error && (
                <p className="px-3 py-2 text-xs text-rose-300" role="alert">
                  {customerQuery.error.message}
                </p>
              )}
              {!searching &&
                !customerQuery.error &&
                results.length === 0 && (
                  <p className="px-3 py-2 text-xs text-slate-500">
                    No match found. Add this as a new customer.
                  </p>
                )}
            </div>
          )}
        </>
      )}
      {!customer && (
        <p className="mt-2 text-[11px] text-slate-500">
          No customer selected · Walk-in sale
        </p>
      )}

      {createModalOpen && (
        <AddCustomerModal
          initialName={search.trim()}
          onClose={() => setCreateModalOpen(false)}
          onCreated={chooseCustomer}
        />
      )}
    </section>
  );
}
