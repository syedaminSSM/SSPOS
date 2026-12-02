import { Suspense, type ReactNode } from "react";
import { requireRole } from "@/lib/role-guard";

async function AdminShell({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole(["admin"]);
  return <div className="min-h-screen pb-20 md:pb-0">{children}</div>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div
          aria-label="Loading administration"
          className="min-h-screen animate-pulse bg-background p-5 text-slate-400 sm:p-8"
        >
          Loading your workspace…
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
