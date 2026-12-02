import { Suspense } from "react";
import { requireRole } from "@/lib/role-guard";
import SaleWorkspace from "../../components/SaleWorkspace";

async function SalesContent() {
  const session = await requireRole(["admin", "manager", "cashier"]);

  return <SaleWorkspace userName={session.user.name ?? "User"} />;
}

function SaleLoading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-5 px-4 py-6">
      <div className="h-8 w-48 rounded-lg bg-slate-800" />
      <div className="h-12 rounded-xl bg-slate-900" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="h-64 rounded-xl bg-slate-900" />
        ))}
      </div>
    </div>
  );
}

export default function SalesPage() {
  return (
    <div className="min-h-screen pb-28 pt-5 lg:pb-10">
      <Suspense fallback={<SaleLoading />}>
        <SalesContent />
      </Suspense>
    </div>
  );
}