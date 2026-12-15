import { desc } from "drizzle-orm";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import AdminUsersTable from "@/components/AdminUsersTable";
import { db } from "@/db";
import { user } from "@/db/schema";
import type { AppRole } from "@/lib/roles";

async function AdminContent() {
  await connection();

  const users = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      appRole: user.appRole,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(desc(user.createdAt));

  const roleCounts: Record<AppRole, number> = {
    admin: 0,
    cashier: 0,
    manager: 0,
  };

  users.forEach(({ appRole }) => {
    roleCounts[appRole]++;
  });

  const listedUsers = users.map((member) => ({
    ...member,
    createdAt: member.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="flex flex-col gap-5 border-b border-slate-800 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">
            Administration
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Team overview
          </h1>
          <p className="mt-2 text-slate-400">
            Manage your team and workspace at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            href="/admin/catalog"
          >
            Manage catalog
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
            href="/sale"
          >
            Open sales workspace
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section
        aria-label="Team statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard label="Team members" value={users.length} accent="blue" />
        <StatCard label="Administrators" value={roleCounts.admin} accent="violet" />
        <StatCard label="Managers" value={roleCounts.manager} accent="cyan" />
        <StatCard label="Cashiers" value={roleCounts.cashier} accent="emerald" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl shadow-black/10">
        <div className="flex flex-col gap-4 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Workspace users</h2>
            <p className="mt-1 text-sm text-slate-400">
              User accounts currently registered in this workspace.
            </p>
          </div>
          <span className="inline-flex w-fit items-center rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-300">
            {users.length} {users.length === 1 ? "member" : "members"}
          </span>
        </div>
        <AdminUsersTable users={listedUsers} />
      </section>
    </div>
  );
}

function StatCard({
  accent,
  label,
  value,
}: {
  accent: "blue" | "violet" | "cyan" | "emerald";
  label: string;
  value: number;
}) {
  const accentStyles = {
    blue: "bg-blue-400",
    violet: "bg-violet-400",
    cyan: "bg-cyan-400",
    emerald: "bg-emerald-400",
  };

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/10">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-slate-400">{label}</p>
        <span className={`size-2.5 rounded-full ${accentStyles[accent]}`} />
      </div>
      <p className="mt-5 text-3xl font-bold tracking-tight text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500">Current workspace total</p>
    </article>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div
          aria-label="Loading administration"
          className="mx-auto max-w-7xl animate-pulse space-y-6"
        >
          <div className="h-28 rounded-2xl bg-slate-900" />
          <div className="h-32 rounded-2xl bg-slate-900" />
          <div className="h-80 rounded-2xl bg-slate-900" />
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
