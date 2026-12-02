import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth-guard";
import { isAppRole } from "@/lib/roles";

type DashboardLayoutProps = {
  children: ReactNode;
};

async function DashboardShell({ children }: DashboardLayoutProps) {
  const session = await requireSession();
  const role = session.user.appRole;

  if (!isAppRole(role)) {
    redirect("/unauthorized");
  }

  return <div className="min-h-screen pb-20 md:pb-0">{children}</div>;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-label="Loading dashboard"
          className="min-h-screen bg-background p-5 text-slate-400 sm:p-8"
        >
          Loading your workspace…
        </div>
      }
    >
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
