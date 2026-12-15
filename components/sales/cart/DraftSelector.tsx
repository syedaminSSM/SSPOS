"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, ChevronDown, Clock3, Pencil } from "lucide-react";
import type { SaleDraft } from "@/app/sale/types";
import { requestJson } from "@/lib/client-api";
import { saleQueryKeys } from "@/lib/sale-query-keys";

type DraftSelectorProps = {
  activeDraftId: string | null;
  onLoad: (draft: SaleDraft) => void;
};

function isSaleDraft(value: unknown): value is SaleDraft {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "items" in value &&
    Array.isArray(value.items) &&
    "total" in value &&
    typeof value.total === "number" &&
    "paymentMethod" in value &&
    (value.paymentMethod === "cash" ||
      value.paymentMethod === "upi" ||
      value.paymentMethod === "card" ||
      value.paymentMethod === "credit") &&
    "pricingTier" in value &&
    (value.pricingTier === "retail" ||
      value.pricingTier === "wholesale" ||
      value.pricingTier === "delivery-wholesale") &&
    "amountPaid" in value &&
    typeof value.amountPaid === "number" &&
    "updatedAt" in value &&
    typeof value.updatedAt === "string" &&
    "customer" in value &&
    (value.customer === null || typeof value.customer === "object")
  );
}

export default function DraftSelector({
  activeDraftId,
  onLoad,
}: DraftSelectorProps) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    right: number;
    maxHeight: number;
  } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const draftsQuery = useQuery({
    queryKey: saleQueryKeys.drafts,
    enabled: open,
    queryFn: async () => {
      const payload = await requestJson("/api/sales/drafts");
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("drafts" in payload) ||
        !Array.isArray(payload.drafts) ||
        !payload.drafts.every(isSaleDraft)
      ) {
        throw new Error("The server returned invalid drafts.");
      }
      return payload.drafts;
    },
  });
  const drafts = draftsQuery.data ?? [];

  useEffect(() => {
    if (!open) return;

    function updateMenuPosition() {
      const button = buttonRef.current;
      if (!button) return;

      const bounds = button.getBoundingClientRect();
      setMenuPosition({
        top: bounds.bottom + 8,
        right: Math.max(8, window.innerWidth - bounds.right),
        maxHeight: Math.max(
          160,
          Math.min(
            window.innerHeight * 0.7,
            544,
            window.innerHeight - bounds.bottom - 16,
          ),
        ),
      });
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        !buttonRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
        setMenuPosition(null);
      }
    }

    updateMenuPosition();
    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  return (
    <div>
      <button
        aria-expanded={open}
        className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition ${
          activeDraftId
            ? "border-blue-500/30 bg-blue-500/10 text-blue-200"
            : "border-slate-700 text-slate-300 hover:bg-slate-800"
        }`}
        onClick={() => {
          setOpen((value) => !value);
          setMenuPosition(null);
        }}
        ref={buttonRef}
        type="button"
      >
        <Bookmark aria-hidden="true" size={15} />
        {activeDraftId ? "Editing draft" : "Saved drafts"}
        <ChevronDown aria-hidden="true" size={14} />
      </button>

      {open &&
        menuPosition &&
        createPortal(
          <div
            className="fixed z-[100] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl"
            ref={menuRef}
            style={{
              top: menuPosition.top,
              right: menuPosition.right,
              maxHeight: menuPosition.maxHeight,
            }}
          >
            <div className="border-b border-slate-800 px-2 pb-2.5 pt-1.5">
              <p className="text-xs font-semibold text-white">Saved drafts</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Select a draft to reopen and continue editing it.
              </p>
            </div>
            {draftsQuery.isPending && (
              <p className="px-2 py-3 text-xs text-slate-500">
                Loading drafts…
              </p>
            )}
            {draftsQuery.error && (
              <p className="px-2 py-3 text-xs text-rose-300" role="alert">
                {draftsQuery.error.message}
              </p>
            )}
            {!draftsQuery.isPending &&
              !draftsQuery.error &&
              drafts.length === 0 && (
                <p className="px-2 py-3 text-xs text-slate-500">
                  No drafts saved yet.
                </p>
              )}
            {drafts.map((draft) => (
              <button
                className={`mt-1 flex w-full items-center justify-between gap-3 rounded-xl border border-transparent px-2.5 py-3 text-left transition hover:border-slate-700 hover:bg-slate-800 ${
                  draft.id === activeDraftId
                    ? "border-blue-500/30 bg-blue-500/10"
                    : ""
                }`}
                key={draft.id}
                onClick={() => {
                  onLoad(draft);
                  setOpen(false);
                  setMenuPosition(null);
                }}
                type="button"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-100">
                    <Pencil
                      aria-hidden="true"
                      className="shrink-0 text-blue-300"
                      size={13}
                    />
                    {draft.customer?.name ?? "Walk-in customer"}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-slate-500">
                    <Clock3 aria-hidden="true" size={11} />
                    {new Date(draft.updatedAt).toLocaleString()}
                    <span>·</span>
                    {draft.customer?.phone ?? "No phone"}
                    <span>·</span>
                    {draft.items.length} products
                    <span>·</span>
                    <span className="capitalize">
                      {draft.pricingTier.replace("-", " ")} tier
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-[11px] text-slate-400">
                    {draft.items
                      .slice(0, 3)
                      .map((item) => `${item.product.name} × ${item.quantity}`)
                      .join(" · ")}
                    {draft.items.length > 3 &&
                      ` · +${draft.items.length - 3} more`}
                  </span>
                  {(draft.items.some((item) => item.deliveryStatus === "ready") ||
                    draft.items.some((item) => item.deliveryStatus === "delivered")) && (
                    <span className="mt-1 block text-[11px] text-emerald-300">
                      {draft.items.filter((item) => item.deliveryStatus === "ready").length} ready
                      {" · "}
                      {draft.items.filter((item) => item.deliveryStatus === "delivered").length} delivered
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-semibold text-white">
                    ₹{draft.total.toFixed(2)}
                  </span>
                  <span className="mt-1 block text-[10px] text-blue-300">
                    Edit draft
                  </span>
                </span>
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
