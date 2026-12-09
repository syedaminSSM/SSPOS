import { Suspense } from "react";
import { requireRole } from "@/lib/role-guard";
import CustomersPageClient from "@/components/customers/CustomersPageClient";

async function CustomersContent() {
  await requireRole(["admin", "manager", "cashier"]);
  return <CustomersPageClient />;
}

export default function CustomersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl animate-pulse space-y-4 px-4 pb-28 pt-6">
          <div className="h-10 w-56 rounded-lg bg-slate-800" />
          <div className="h-64 rounded-2xl bg-slate-900" />
        </div>
      }
    >
      <CustomersContent />
    </Suspense>
  );
}
