"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const inputClassName =
  "w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

export default function InitialAdminRegistrationPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/initial-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.error ?? "Admin registration failed.");
        return;
      }

      const { error: signInError } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe: true,
        callbackURL: "/admin",
      });
      if (signInError) {
        setError(
          "Admin access is ready, but sign-in failed. Please sign in with these credentials.",
        );
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to register the administrator. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-background px-4 py-12 sm:px-6">
      <section className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-black/30 sm:p-9">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-300">
          Workspace setup
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
          Register initial administrator
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Use the exact email and password configured in the deployment
          environment. Admin access is assigned only when both values match.
        </p>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-2 block text-sm font-medium text-slate-300"
              htmlFor="admin-name"
            >
              Full name
            </label>
            <input
              autoComplete="name"
              className={inputClassName}
              id="admin-name"
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              required
              value={name}
            />
          </div>

          <div>
            <label
              className="mb-2 block text-sm font-medium text-slate-300"
              htmlFor="admin-email"
            >
              Administrator email
            </label>
            <input
              autoComplete="email"
              className={inputClassName}
              id="admin-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@example.com"
              required
              type="email"
              value={email}
            />
          </div>

          <div>
            <label
              className="mb-2 block text-sm font-medium text-slate-300"
              htmlFor="admin-password"
            >
              Administrator password
            </label>
            <input
              autoComplete="new-password"
              className={inputClassName}
              id="admin-password"
              maxLength={128}
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Use the configured password"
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
            className="w-full rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={loading}
            type="submit"
          >
            {loading ? "Registering administrator..." : "Register as admin"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already registered?{" "}
          <Link
            className="font-medium text-blue-300 hover:text-blue-200 hover:underline"
            href="/login"
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}