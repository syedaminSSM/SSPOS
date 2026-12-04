"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Plus, Search, UserRound, X } from "lucide-react";
import type { Customer } from "@/app/sale/types";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type CustomerSelectorProps = {
  customer: Customer | null;
  onChange: (customer: Customer | null) => void;
};

function readError(payload: unknown, fallback: string) {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return fallback;
}

function isCustomer(value: unknown): value is Customer {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "phone" in value &&
    typeof value.phone === "string" &&
    "email" in value &&
    (typeof value.email === "string" || value.email === null) &&
    "address" in value &&
    (typeof value.address === "string" || value.address === null)
  );
}

export default function CustomerSelector({
  customer,
  onChange,
}: CustomerSelectorProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [existingCustomer, setExistingCustomer] = useState<Customer | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      250,
    );
    return () => window.clearTimeout(timeout);
  }, [search]);

  const customerQuery = useQuery({
    queryKey: saleQueryKeys.customerSearch(debouncedSearch.toLowerCase()),
    enabled: !customer && !creating && debouncedSearch.length >= 2,
    queryFn: async ({ signal }) => {
      const payload = await requestJson(
        `/api/customers?q=${encodeURIComponent(debouncedSearch)}`,
        { signal },
      );
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("customers" in payload) ||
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
    setCreating(false);
    setError("");
    setExistingCustomer(null);
  }

  async function createCustomer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setExistingCustomer(null);
    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, address }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        if (
          response.status === 409 &&
          typeof payload === "object" &&
          payload !== null &&
          "customer" in payload
        ) {
          if (isCustomer(payload.customer)) {
            setExistingCustomer(payload.customer);
          }
          setError(readError(payload, "Customer already exists."));
          return;
        }
        throw new Error(readError(payload, "Unable to save customer."));
      }
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("customer" in payload) ||
        !isCustomer(payload.customer)
      ) {
        throw new Error("The server returned an invalid customer.");
      }

      chooseCustomer(payload.customer);
      void queryClient.invalidateQueries({ queryKey: ["customers", "search"] });
      void queryClient.invalidateQueries({
        queryKey: saleQueryKeys.historyFilters,
      });
      setName("");
      setPhone("");
      setEmail("");
      setAddress("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save customer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="customer-heading" className="border-b border-slate-800 px-4 py-4 sm:px-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300">
            <UserRound aria-hidden="true" size={16} />
          </span>
          <div>
            <h3 id="customer-heading" className="text-sm font-semibold text-white">
              Customer
            </h3>
            <p className="text-[11px] text-slate-500">Attach details or use walk-in</p>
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
            <p className="truncate text-sm font-medium text-white">{customer.name}</p>
            <p className="text-xs text-slate-400">{customer.phone}</p>
          </div>
          <Check aria-label="Customer selected" className="shrink-0 text-blue-300" size={18} />
        </div>
      ) : creating ? (
        <form className="space-y-2.5" onSubmit={createCustomer}>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              autoComplete="name"
              className="h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
              onChange={(event) => setName(event.target.value)}
              placeholder="Customer name *"
              required
              value={name}
            />
            <input
              autoComplete="tel"
              className="h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Phone number *"
              required
              value={phone}
            />
            <input
              autoComplete="email"
              className="h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email (optional)"
              type="email"
              value={email}
            />
            <input
              autoComplete="street-address"
              className="h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Address (optional)"
              value={address}
            />
          </div>
          {error && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2"
              role="alert"
            >
              <p className="text-xs text-rose-300">{error}</p>
              {existingCustomer && (
                <button
                  className="text-xs font-semibold text-blue-300 underline underline-offset-2 hover:text-blue-200"
                  onClick={() => chooseCustomer(existingCustomer)}
                  type="button"
                >
                  Use {existingCustomer.name}
                </button>
              )}
            </div>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              className="rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-white"
              onClick={() => {
                setCreating(false);
                setError("");
                setExistingCustomer(null);
              }}
              type="button"
            >
              Cancel
            </button>
            <button
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-400 disabled:opacity-50"
              disabled={saving}
              type="submit"
            >
              <Plus aria-hidden="true" size={14} />
              {saving ? "Saving..." : "Save customer"}
            </button>
          </div>
        </form>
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
                autoComplete="off"
                aria-controls="customer-results"
                className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 pl-9 pr-9 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
                onChange={(event) => {
                  setSearch(event.target.value);
                  setError("");
                }}
                placeholder="Find by name or phone"
                role="combobox"
                aria-expanded={!customer && search.trim().length >= 2}
                value={search}
              />
              {search && (
                <button
                  aria-label="Clear customer search"
                  className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-800 hover:text-white"
                  onClick={() => {
                    setSearch("");
                    setError("");
                  }}
                  type="button"
                >
                  <X aria-hidden="true" size={14} />
                </button>
              )}
            </label>
            <button
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white"
              onClick={() => {
                setCreating(true);
                setName(search.trim());
                setError("");
              }}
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
                <p className="px-3 py-2 text-xs text-slate-500">Searching customers…</p>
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
                    <span className="text-xs text-slate-500">{result.phone}</span>
                  </span>
                  <ChevronDown aria-hidden="true" className="-rotate-90 text-slate-500" size={16} />
                </button>
              ))}
              {customerQuery.error && (
                <p className="px-3 py-2 text-xs text-rose-300" role="alert">
                  {customerQuery.error.message}
                </p>
              )}
              {error && <p className="px-3 py-2 text-xs text-rose-300">{error}</p>}
              {!searching &&
                !customerQuery.error &&
                !error &&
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
    </section>
  );
}
