import { Suspense } from "react";
import { requireRole } from "@/lib/role-guard";
import SaleWorkspace from "@/components/sales/workspace/SaleWorkspace";

async function SalesContent() {
  const session = await requireRole(["admin", "manager", "cashier"]);

  return (
    <SaleWorkspace
      userId={session.user.id}
      userName={session.user.name ?? "User"}
    />
  );
}

function SaleLoading() {
  return (
    <div className="mx-auto flex h-full min-h-0 max-w-7xl flex-col gap-5 px-3 py-3">
      <div className="h-8 w-48 shrink-0 animate-pulse rounded-lg bg-slate-800" />
      <div className="h-12 shrink-0 animate-pulse rounded-xl bg-slate-900" />

      <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-64 animate-pulse rounded-xl bg-slate-900"
          />
        ))}
      </div>
    </div>
  );
}

export default function SalesPage() {
  return (
    <div className="min-h-[calc(100dvh-10rem)] px-1 pb-3 md:h-[calc(100dvh-10.75rem)] md:min-h-0 md:overflow-hidden">
      <Suspense fallback={<SaleLoading />}>
        <SalesContent />
      </Suspense>
    </div>
  );
}