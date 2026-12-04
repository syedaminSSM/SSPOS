import { Suspense } from "react";
import SalesHistoryPageClient from "@/components/sales/SalesHistoryPageClient";
import { requireRole } from "@/lib/role-guard";

async function SalesHistoryContent() {
  await requireRole(["admin", "manager", "cashier"]);
  return <SalesHistoryPageClient />;
}

export default function SalesHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 pb-28 pt-6">
          <div className="h-10 w-56 rounded-lg bg-slate-800" />
          <div className="h-64 rounded-2xl bg-slate-900" />
        </div>
      }
    >
      <SalesHistoryContent />
    </Suspense>
  );
}
