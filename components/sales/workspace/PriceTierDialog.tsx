"use client";

import { X } from "lucide-react";
import type { SalePriceTier } from "@/app/sale/types";

type PriceTierDialogProps = {
  action: "save" | "save-new" | "complete" | null;
  onCancel: () => void;
  onChoose: (tier: SalePriceTier) => void;
};

const tiers: { value: SalePriceTier; label: string }[] = [
  { value: "retail", label: "Retail · R invoice" },
  { value: "wholesale", label: "Wholesale · W invoice" },
  { value: "delivery-wholesale", label: "Delivery wholesale · D invoice" },
];

export default function PriceTierDialog({
  action,
  onCancel,
  onChoose,
}: PriceTierDialogProps) {
  if (!action) return null;

  const actionLabel = action === "complete" ? "invoice" : "draft";

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <section
        aria-labelledby="tier-confirm-title"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white" id="tier-confirm-title">
              Choose a sale price tier
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              All items have custom prices. Choose the tier for this {actionLabel};
              custom prices will not change.
            </p>
          </div>
          <button
            aria-label="Cancel"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            onClick={onCancel}
            type="button"
          >
            <X aria-hidden="true" size={17} />
          </button>
        </div>

        <div className="mt-5 grid gap-2">
          {tiers.map((tier) => (
            <button
              className="flex min-h-11 items-center justify-between rounded-xl border border-slate-700 px-3 text-left text-sm font-semibold text-slate-200 transition hover:border-blue-400 hover:bg-blue-500/10 hover:text-white"
              key={tier.value}
              onClick={() => onChoose(tier.value)}
              type="button"
            >
              {tier.label}
              <span aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
