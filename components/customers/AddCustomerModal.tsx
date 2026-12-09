"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, UserRound, X } from "lucide-react";
import type { Customer } from "@/app/sale/types";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type AddCustomerModalProps = {
  initialName?: string;
  customer?: Customer;
  onClose: () => void;
  onCreated: (customer: Customer) => void;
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

export default function AddCustomerModal({
  initialName = "",
  customer,
  onClose,
  onCreated,
}: AddCustomerModalProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(customer?.name ?? initialName);
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [address, setAddress] = useState(customer?.address ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [existingCustomer, setExistingCustomer] = useState<Customer | null>(
    null,
  );

  async function createCustomer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setExistingCustomer(null);

    try {
      const payload = await requestJson(
        customer
          ? `/api/customers/${encodeURIComponent(customer.id)}`
          : "/api/customers",
        {
        method: customer ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email, address }),
        },
      );

      if (!isRecord(payload) || !isCustomer(payload.customer)) {
        throw new Error("The server returned an invalid customer.");
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customers", "search"] }),
        queryClient.invalidateQueries({ queryKey: saleQueryKeys.historyFilters }),
        queryClient.invalidateQueries({ queryKey: saleQueryKeys.customerCredits }),
        queryClient.invalidateQueries({ queryKey: ["customers", "directory"] }),
      ]);
      onCreated(payload.customer);
    } catch (caught) {
      if (
        !customer &&
        caught instanceof Error &&
        caught.message.includes("already exists")
      ) {
        try {
          const existing = await requestJson(
            `/api/customers?q=${encodeURIComponent(phone.replace(/\D/g, ""))}`,
          );
          if (
            isRecord(existing) &&
            Array.isArray(existing.customers) &&
            isCustomer(existing.customers[0])
          ) {
            setExistingCustomer(existing.customers[0]);
          }
        } catch {
          // Keep the original duplicate-phone error visible if lookup fails.
        }
      }
      setError(
        caught instanceof Error ? caught.message : "Unable to save customer.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        aria-labelledby="add-customer-title"
        aria-modal="true"
        className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-slate-700 bg-slate-950 p-4 shadow-2xl sm:rounded-2xl sm:p-6"
        role="dialog"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
              <UserRound aria-hidden="true" size={19} />
            </span>
            <div>
              <h2
                className="text-lg font-bold text-white"
                id="add-customer-title"
              >
                {customer ? "Edit customer" : "Add new customer"}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Name and a valid phone number are required.
              </p>
            </div>
          </div>
          <button
            aria-label="Close add customer dialog"
            className="flex size-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
            disabled={saving}
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <form className="space-y-4" onSubmit={createCustomer}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-400">
              Customer name *
              <input
                autoComplete="name"
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-400"
                maxLength={100}
                minLength={2}
                onChange={(event) => setName(event.target.value)}
                placeholder="Full name or business name"
                required
                value={name}
              />
            </label>
            <label className="text-xs font-medium text-slate-400">
              Phone number *
              <input
                autoComplete="tel"
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-400"
                maxLength={24}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="7–15 digits"
                required
                type="tel"
                value={phone}
              />
            </label>
            <label className="text-xs font-medium text-slate-400">
              Email (optional)
              <input
                autoComplete="email"
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-400"
                maxLength={200}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                type="email"
                value={email}
              />
            </label>
            <label className="text-xs font-medium text-slate-400">
              Address (optional)
              <input
                autoComplete="street-address"
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-400"
                maxLength={500}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Street, area, city"
                value={address}
              />
            </label>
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
                  onClick={() => onCreated(existingCustomer)}
                  type="button"
                >
                  Use {existingCustomer.name}
                </button>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              className="h-10 rounded-lg px-4 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              disabled={saving}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
              disabled={saving}
              type="submit"
            >
              <Plus aria-hidden="true" size={15} />
              {saving
                ? customer
                  ? "Saving changes…"
                  : "Saving customer…"
                : customer
                  ? "Save changes"
                  : "Save customer"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
