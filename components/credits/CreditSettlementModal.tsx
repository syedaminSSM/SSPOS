"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Search, WalletCards, X } from "lucide-react";
import { requestJson } from "@/lib/client-api";

type PaymentMethod = "cash" | "upi" | "card";

export type CreditCustomerSummary = {
  id: string;
  name: string;
  phone: string;
  address: string | null;
  balance: number;
};

type CreditSettlementModalProps = {
  open: boolean;
  customers: CreditCustomerSummary[];
  onClose: () => void;
  onSettled: (customerId: string) => void | Promise<void>;
};

const paymentOptions: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
];

function formatCurrency(value: number) {
  return `₹${value.toFixed(2)}`;
}

export default function CreditSettlementModal({
  open,
  customers,
  onClose,
  onSettled,
}: CreditSettlementModalProps) {
  const [search, setSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const selectedCustomer =
    customers.find((customer) => customer.id === customerId) ?? null;
  const matchingCustomers = customers
    .filter((customer) => customer.balance > 0)
    .filter((customer) => {
      const query = search.trim().toLocaleLowerCase();
      return (
        !query ||
        customer.name.toLocaleLowerCase().includes(query) ||
        customer.phone.includes(query)
      );
    });
  function closeModal() {
    if (settlementMutation.isPending) return;
    setSearch("");
    setCustomerId("");
    setAmount("");
    setNote("");
    setError("");
    onClose();
  }

  const settlementMutation = useMutation({
    mutationFn: async (settlementAmount: number) => {
      if (!selectedCustomer) throw new Error("Select a customer first.");
      const payload = await requestJson(
        `/api/customers/${encodeURIComponent(selectedCustomer.id)}/credits`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: settlementAmount,
            paymentMethod,
            note: note.trim() || undefined,
          }),
        },
      );
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("balance" in payload) ||
        typeof payload.balance !== "number"
      ) {
        throw new Error("The server returned an invalid settlement response.");
      }
      return selectedCustomer.id;
    },
    onSuccess: async (settledCustomerId) => {
      await onSettled(settledCustomerId);
      setSearch("");
      setCustomerId("");
      setAmount("");
      setNote("");
      setError("");
      onClose();
    },
    onError: (caught) => {
      setError(
        caught instanceof Error ? caught.message : "Unable to record payment.",
      );
    },
  });

  if (!open) return null;

  function settle(settlementAmount: number) {
    if (!selectedCustomer || settlementAmount <= 0) return;
    setError("");
    settlementMutation.mutate(
      Math.round(Math.min(settlementAmount, selectedCustomer.balance) * 100) /
        100,
    );
  }

  function submitCustomSettlement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedAmount = Number(amount);
    if (
      !selectedCustomer ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0 ||
      parsedAmount > selectedCustomer.balance
    ) {
      setError("Enter a payment between ₹0.01 and the outstanding balance.");
      return;
    }
    settle(parsedAmount);
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
    >
      <section
        aria-labelledby="settle-credit-title"
        aria-modal="true"
        className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl border border-slate-700 bg-slate-950 p-4 shadow-2xl sm:rounded-2xl sm:p-6"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
              <WalletCards aria-hidden="true" size={19} />
            </span>
            <div>
              <h2
                className="text-lg font-bold text-white"
                id="settle-credit-title"
              >
                Settle customer credit
              </h2>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Select an account, then record the full balance or any custom
                amount received.
              </p>
            </div>
          </div>
          <button
            aria-label="Close settlement dialog"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            disabled={settlementMutation.isPending}
            onClick={closeModal}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <div className="mt-5">
          <label className="relative block">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              size={16}
            />
            <input
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900 pl-9 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
              onChange={(event) => {
                setSearch(event.target.value);
                setCustomerId("");
                setError("");
              }}
              onFocus={() => {
                if (selectedCustomer) {
                  setCustomerId("");
                  setSearch("");
                  setAmount("");
                }
              }}
              placeholder="Find customer by name or phone"
              value={selectedCustomer ? selectedCustomer.name : search}
            />
          </label>

          {!selectedCustomer && (
            <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-800 bg-slate-900">
              {matchingCustomers.length > 0 ? (
                matchingCustomers.map((customer) => (
                  <button
                    className="flex w-full items-center justify-between gap-3 border-b border-slate-800 px-3 py-2.5 text-left last:border-0 hover:bg-slate-800"
                    key={customer.id}
                    onClick={() => {
                      setCustomerId(customer.id);
                      setSearch("");
                      setAmount("");
                    }}
                    type="button"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-white">
                        {customer.name}
                      </span>
                      <span className="text-xs text-slate-500">
                        {customer.phone}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-amber-300">
                      {formatCurrency(customer.balance)}
                    </span>
                  </button>
                ))
              ) : (
                <p className="px-3 py-3 text-xs text-slate-500">
                  No customers with an outstanding balance match.
                </p>
              )}
            </div>
          )}
        </div>

        {selectedCustomer && (
          <form
            className="mt-4 space-y-3"
            onSubmit={submitCustomSettlement}
          >
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-3">
              <div>
                <p className="text-sm font-semibold text-white">
                  {selectedCustomer.name}
                </p>
                <p className="text-xs text-slate-400">
                  {selectedCustomer.phone}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-amber-200">Outstanding</p>
                <p className="text-lg font-bold tabular-nums text-white">
                  {formatCurrency(selectedCustomer.balance)}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-slate-400">
                Custom amount
                <span className="relative mt-1.5 block">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                    ₹
                  </span>
                  <input
                    className="h-11 w-full rounded-lg border border-slate-700 bg-slate-900 pl-7 pr-3 text-sm text-white outline-none focus:border-blue-400"
                    max={selectedCustomer.balance}
                    min="0.01"
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="Enter amount"
                    step="0.01"
                    type="number"
                    value={amount}
                  />
                </span>
              </label>
              <label className="text-xs font-medium text-slate-400">
                Payment method
                <select
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none focus:border-blue-400"
                  onChange={(event) =>
                    setPaymentMethod(event.target.value as PaymentMethod)
                  }
                  value={paymentMethod}
                >
                  {paymentOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium text-slate-400">
              Note (optional)
              <input
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-400"
                maxLength={300}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Receipt reference or payment note"
                value={note}
              />
            </label>

            {error && (
              <p
                className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
                role="alert"
              >
                {error}
              </p>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
                disabled={settlementMutation.isPending}
                onClick={() => settle(selectedCustomer.balance)}
                type="button"
              >
                <CheckCircle2 aria-hidden="true" size={16} />
                {settlementMutation.isPending
                  ? "Recording…"
                  : `Settle full balance · ${formatCurrency(selectedCustomer.balance)}`}
              </button>
              <button
                className="h-11 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
                disabled={
                  settlementMutation.isPending ||
                  !amount ||
                  Number(amount) <= 0
                }
                type="submit"
              >
                {settlementMutation.isPending
                  ? "Recording…"
                  : "Record custom payment"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
