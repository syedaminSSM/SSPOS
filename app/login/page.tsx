"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const inputClassName =
  "w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
        rememberMe: true,
        callbackURL: "/dashboard",
      });

      if (signInError) {
        setError(signInError.message ?? "Login failed");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-background px-4 py-12 sm:px-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 shadow-2xl shadow-black/30 md:grid-cols-2">
        <section className="hidden flex-col justify-between border-r border-slate-800 bg-gradient-to-br from-blue-950/70 via-slate-950 to-slate-950 p-10 text-white md:flex">
          <Link className="text-xl font-bold" href="/">
            Stock<span className="text-blue-400">wise</span>
          </Link>
          <div className="py-12">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">
              Welcome back
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-tight">
              Sign in to your store workspace.
            </h1>
            <p className="mt-5 leading-7 text-slate-300">
              Pick up where your team left off and keep your day moving.
            </p>
          </div>
          <p className="text-sm text-slate-400">
            Inventory, sales, and your team in one place.
          </p>
        </section>

        <section className="p-6 sm:p-10">
          <div className="mb-8 md:hidden">
            <Link             className="text-xl font-bold text-white" href="/">
              SS<span className="text-blue-600">POS</span>
            </Link>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Sign in
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Enter your account details to continue.
          </p>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                className="mb-2 block text-sm font-medium text-slate-300"
                htmlFor="email"
              >
                Email address
              </label>
              <input
                autoComplete="email"
                className={inputClassName}
                id="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </div>

            <div>
              <label
                className="mb-2 block text-sm font-medium text-slate-300"
                htmlFor="password"
              >
                Password
              </label>
              <input
                autoComplete="current-password"
                className={inputClassName}
                id="password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Your password"
                required
                type="password"
                value={password}
              />
            </div>

            {error && (
              <p className="text-sm text-rose-300" role="alert">
                {error}
              </p>
            )}

            <button
              className="w-full rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={loading}
              type="submit"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Don&apos;t have an account?{" "}
            <Link
              className="font-semibold text-blue-300 hover:text-blue-200 hover:underline"
              href="/register"
            >
              Create one
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
