import { Suspense } from "react";
import { requireRole } from "@/lib/role-guard";
import CreditHistoryPageClient from "@/components/credits/CreditHistoryPageClient";

async function CreditHistoryContent() {
  await requireRole(["admin", "manager", "cashier"]);
  return <CreditHistoryPageClient />;
}

export default function CreditHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 pb-28 pt-6">
          <div className="h-10 w-64 rounded-lg bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-900" />
          <div className="h-64 rounded-2xl bg-slate-900" />
        </div>
      }
    >
      <CreditHistoryContent />
    </Suspense>
  );
}
