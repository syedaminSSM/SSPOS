"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { APP_ROLES, type AppRole } from "@/lib/roles";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  appRole: AppRole;
  emailVerified: boolean;
  createdAt: string;
};

export default function AdminUsersTable({ users }: { users: AdminUser[] }) {
  const [search, setSearch] = useState("");
  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return users;

    return users.filter((member) =>
      [member.name, member.email, member.appRole].some((value) =>
        value.toLowerCase().includes(normalizedSearch),
      ),
    );
  }, [search, users]);

  return (
    <>
      <div className="border-b border-slate-800 p-4 sm:px-6">
        <label className="relative block max-w-md">
          <span className="sr-only">Search users</span>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <circle cx="11" cy="11" r="7" strokeWidth="1.7" />
            <path d="m16 16 4 4" strokeLinecap="round" strokeWidth="1.7" />
          </svg>
          <input
            className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-2.5 pl-10 pr-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email, or role"
            type="search"
            value={search}
          />
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-170 text-left text-sm">
          <thead className="bg-slate-950/50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-6 py-3.5 font-semibold" scope="col">
                Team member
              </th>
              <th className="px-6 py-3.5 font-semibold" scope="col">
                Role
              </th>
              <th className="px-6 py-3.5 font-semibold" scope="col">
                Email status
              </th>
              <th className="px-6 py-3.5 font-semibold" scope="col">
                Joined
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredUsers.map((member) => (
              <AdminUserRow key={`${member.id}-${member.appRole}`} member={member} />
            ))}
            {filteredUsers.length === 0 && (
              <tr>
                <td
                  className="px-6 py-12 text-center text-sm text-slate-500"
                  colSpan={4}
                >
                  {users.length === 0
                    ? "No team members have registered yet."
                    : "No users match your search."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-slate-800 px-6 py-3 text-xs text-slate-500">
        Showing {filteredUsers.length} of {users.length} users
      </div>
    </>
  );
}

function AdminUserRow({ member }: { member: AdminUser }) {
  const router = useRouter();
  const [role, setRole] = useState(member.appRole);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveRole() {
    if (role === member.appRole) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(member.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appRole: role }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(result?.error ?? "Unable to update this user's role.");
        return;
      }
      router.refresh();
    } catch {
      setError("Unable to reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <tr className="transition hover:bg-slate-800/40">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-500/30 to-violet-500/30 text-sm font-bold text-blue-100 ring-1 ring-white/10">
            {getInitials(member.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-100">
              {member.name}
            </p>
            <p className="truncate text-xs text-slate-500">{member.email}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="flex min-w-56 items-center gap-2">
          <select
            aria-label={`Role for ${member.name}`}
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm capitalize text-slate-100 outline-none focus:border-blue-400"
            disabled={saving}
            onChange={(event) => setRole(event.target.value as AppRole)}
            value={role}
          >
            {APP_ROLES.map((appRole) => (
              <option key={appRole} value={appRole}>
                {appRole}
              </option>
            ))}
          </select>
          <button
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={saving || role === member.appRole}
            onClick={saveRole}
            type="button"
          >
            {saving ? "Saving" : "Save"}
          </button>
        </div>
        {error && (
          <p className="mt-2 max-w-64 text-xs text-rose-300" role="alert">
            {error}
          </p>
        )}
      </td>
      <td className="px-6 py-4">
        <span
          className={`inline-flex items-center gap-2 text-xs font-medium ${
            member.emailVerified ? "text-emerald-300" : "text-amber-300"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${
              member.emailVerified ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          {member.emailVerified ? "Verified" : "Pending"}
        </span>
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-slate-400">
        {new Intl.DateTimeFormat("en", {
          dateStyle: "medium",
        }).format(new Date(member.createdAt))}
      </td>
    </tr>
  );
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
