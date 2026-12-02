import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center bg-background px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-blue-300">
        403
      </p>
      <h1 className="mt-3 text-3xl font-bold text-white">Access denied</h1>
      <p className="mt-3 max-w-md text-slate-400">
        You don&apos;t have permission to access this page.
      </p>
      <Link
        className="mt-6 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-400"
        href="/dashboard"
      >
        Go to dashboard
      </Link>
    </main>
  );
}