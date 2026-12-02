import { requireSession } from "@/lib/auth-guard";

export default async function DashboardPage() {
  const session = await requireSession();

  return (
    <div className="mx-auto max-w-6xl">
      <div>
        <p className="text-sm font-medium text-blue-300">Store workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
          Welcome, {session.user.name}
        </h1>
        <p className="mt-2 text-slate-400">
          Here&apos;s your workspace for today.
        </p>
      </div>

      <section
        aria-label="Workspace information"
        className="mt-8 grid gap-5 sm:grid-cols-2"
      >
        <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-black/10">
          <h2 className="text-sm font-medium text-slate-400">Signed in as</h2>
          <p className="mt-2 break-all text-lg font-semibold text-white">
            {session.user.email}
          </p>
        </article>
        <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-black/10">
          <h2 className="text-sm font-medium text-slate-400">Account role</h2>
          <p className="mt-2 text-lg font-semibold capitalize text-white">
            {session.user.appRole}
          </p>
        </article>
      </section>
    </div>
  );
}