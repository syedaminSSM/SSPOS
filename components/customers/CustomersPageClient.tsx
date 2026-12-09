"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  UserRound,
  UsersRound,
} from "lucide-react";
import type { Customer } from "@/app/sale/types";
import AddCustomerModal from "@/components/customers/AddCustomerModal";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type CustomerDirectoryEntry = Customer & {
  createdAt: string;
};

type CustomerPage = {
  customers: CustomerDirectoryEntry[];
  page: number;
  pageSize: number;
  totalCount: number;
};

const pageSize = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCustomer(value: unknown): value is CustomerDirectoryEntry {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.phone === "string" &&
    (typeof value.email === "string" || value.email === null) &&
    (typeof value.address === "string" || value.address === null) &&
    typeof value.createdAt === "string"
  );
}

function isCustomerPage(value: unknown): value is CustomerPage {
  return (
    isRecord(value) &&
    Array.isArray(value.customers) &&
    value.customers.every(isCustomer) &&
    typeof value.page === "number" &&
    typeof value.pageSize === "number" &&
    typeof value.totalCount === "number"
  );
}

export default function CustomersPageClient() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] =
    useState<CustomerDirectoryEntry | null>(null);
  const customerQuery = useQuery({
    queryKey: ["customers", "directory", search.trim(), page],
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({
        page: String(page),
        ...(search.trim() ? { q: search.trim() } : {}),
      });
      const payload = await requestJson(`/api/customers/directory?${params}`, {
        signal,
      });
      if (!isCustomerPage(payload)) {
        throw new Error("The server returned an invalid customer list.");
      }
      return payload;
    },
  });

  const customers = customerQuery.data?.customers ?? [];
  const totalCount = customerQuery.data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const start = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalCount);

  const deleteCustomerMutation = useMutation({
    mutationFn: async (customer: CustomerDirectoryEntry) => {
      await requestJson(`/api/customers/${encodeURIComponent(customer.id)}`, {
        method: "DELETE",
      });
    },
    onSuccess: async () => {
      if (customers.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customers", "directory"] }),
        queryClient.invalidateQueries({ queryKey: ["customers", "search"] }),
        queryClient.invalidateQueries({
          queryKey: saleQueryKeys.customerCredits,
        }),
        queryClient.invalidateQueries({
          queryKey: saleQueryKeys.historyFilters,
        }),
      ]);
    },
  });

  function handleCreated() {
    setAddModalOpen(false);
    setSearch("");
    setPage(1);
    void customerQuery.refetch();
  }

  function requestDelete(customer: CustomerDirectoryEntry) {
    const confirmed = window.confirm(
      `Delete ${customer.name}? Customers with sales, drafts, or credit payments cannot be deleted.`,
    );
    if (confirmed) deleteCustomerMutation.mutate(customer);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <UsersRound
              aria-hidden="true"
              className="text-blue-300"
              size={20}
            />
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
              Customer management
            </p>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Customers
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            View customer contact details and add new customer accounts.
          </p>
        </div>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-500"
          onClick={() => setAddModalOpen(true)}
          type="button"
        >
          <Plus aria-hidden="true" size={17} />
          Add customer
        </button>
      </header>

      {deleteCustomerMutation.error && (
        <p
          className="mb-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          role="alert"
        >
          {deleteCustomerMutation.error.message}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-4">
          <div>
            <h2 className="font-semibold text-white">Customer list</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {customerQuery.isPending
                ? "Loading customer accounts…"
                : `${totalCount.toLocaleString()} customer${totalCount === 1 ? "" : "s"}`}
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
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search name or phone"
              value={search}
            />
          </label>
        </div>

        {customerQuery.isPending ? (
          <div className="animate-pulse space-y-3 p-4">
            {Array.from({ length: 5 }, (_, index) => (
              <div className="h-14 rounded-lg bg-slate-800" key={index} />
            ))}
          </div>
        ) : customerQuery.error ? (
          <div className="p-5">
            <p className="text-sm text-rose-300" role="alert">
              {customerQuery.error.message}
            </p>
            <button
              className="mt-2 text-xs font-semibold text-blue-300 hover:text-blue-200"
              onClick={() => void customerQuery.refetch()}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : customers.length > 0 ? (
          <div className="divide-y divide-slate-800">
            {customers.map((customer) => (
              <article
                className="flex flex-wrap items-start gap-3 px-4 py-4 sm:flex-nowrap sm:items-center"
                key={customer.id}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
                  <UserRound aria-hidden="true" size={18} />
                </span>
                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {customer.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Added {new Date(customer.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <p className="flex min-w-0 items-center gap-2 text-xs text-slate-300">
                    <Phone
                      aria-hidden="true"
                      className="shrink-0 text-slate-500"
                      size={14}
                    />
                    <span className="truncate">{customer.phone}</span>
                  </p>
                  <div className="space-y-1">
                    {customer.email && (
                      <p className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
                        <Mail
                          aria-hidden="true"
                          className="shrink-0 text-slate-500"
                          size={14}
                        />
                        <span className="truncate">{customer.email}</span>
                      </p>
                    )}
                    {customer.address && (
                      <p className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
                        <MapPin
                          aria-hidden="true"
                          className="shrink-0 text-slate-500"
                          size={14}
                        />
                        <span className="truncate">{customer.address}</span>
                      </p>
                    )}
                    {!customer.email && !customer.address && (
                      <span className="text-xs text-slate-600">
                        No additional details
                      </span>
                    )}
                  </div>
                </div>
                <div className="ml-auto flex shrink-0 gap-2">
                  <button
                    aria-label={`Edit ${customer.name}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 text-xs font-semibold text-slate-300 transition hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-blue-200"
                    onClick={() => setEditingCustomer(customer)}
                    type="button"
                  >
                    <Pencil aria-hidden="true" size={14} />
                    <span className="hidden sm:inline">Edit</span>
                  </button>
                  <button
                    aria-label={`Delete ${customer.name}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 text-xs font-semibold text-rose-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={deleteCustomerMutation.isPending}
                    onClick={() => requestDelete(customer)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={14} />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="px-4 py-12 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-800 text-slate-500">
              <UsersRound aria-hidden="true" size={20} />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-200">
              {search ? "No matching customers" : "No customers yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {search
                ? "Try another name or phone number."
                : "Add a customer to get started."}
            </p>
          </div>
        )}

        {totalCount > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-4 py-3">
            <p className="text-xs text-slate-500">
              Showing {start}–{end} of {totalCount}
            </p>
            <div className="flex items-center gap-2">
              <button
                aria-label="Previous page"
                className="flex size-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={page <= 1 || customerQuery.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                type="button"
              >
                <ChevronLeft aria-hidden="true" size={17} />
              </button>
              <span className="min-w-20 text-center text-xs text-slate-400">
                Page {page} of {totalPages}
              </span>
              <button
                aria-label="Next page"
                className="flex size-9 items-center justify-center rounded-lg border border-slate-700 text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={page >= totalPages || customerQuery.isFetching}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                type="button"
              >
                <ChevronRight aria-hidden="true" size={17} />
              </button>
            </div>
          </footer>
        )}
      </section>

      {addModalOpen && (
        <AddCustomerModal
          onClose={() => setAddModalOpen(false)}
          onCreated={handleCreated}
        />
      )}
      {editingCustomer && (
        <AddCustomerModal
          customer={editingCustomer}
          onClose={() => setEditingCustomer(null)}
          onCreated={() => {
            setEditingCustomer(null);
            void customerQuery.refetch();
          }}
        />
      )}
    </main>
  );
}
