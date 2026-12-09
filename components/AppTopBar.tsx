"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  ChevronDown,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { authClient } from "@/lib/auth-client";
import { isAppRole } from "@/lib/roles";
import { useUserStore } from "@/store/user-store";
import ThemeToggle from "@/components/ThemeToggle";
import { LogoutButton } from "@/components/LogoutButton";
import useHydrated from "@/components/useHydrated";

type OpenMenu = "account" | "notifications" | null;

export default function AppTopBar() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const hasMounted = useHydrated();
  const [openMenu, setOpenMenu] = useState<{
    name: OpenMenu;
    pathname: string;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const setUser = useUserStore((state) => state.setUser);
  const previousUserId = useRef<string | null>(null);
  const user = session?.user;
  const role = user?.appRole;
  const validRole = isAppRole(role) ? role : null;
  const userId = user?.id ?? null;
  const userName = user?.name ?? "";
  const userEmail = user?.email ?? "";
  const activeMenu =
    openMenu?.pathname === pathname ? openMenu.name : null;

  useEffect(() => {
    if (previousUserId.current && previousUserId.current !== userId) {
      queryClient.clear();
    }
    previousUserId.current = userId;

    if (!userId || !validRole) {
      setUser(null);
      return;
    }

    setUser({
      id: userId,
      name: userName,
      email: userEmail,
      role: validRole,
    });
  }, [queryClient, setUser, userEmail, userId, userName, validRole]);

  useEffect(() => {
    if (!activeMenu) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpenMenu(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenu(null);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeMenu]);

  if (!hasMounted || !user) return null;

  const initials =
    user.name
      ?.trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() ?? "";
  const workspaceLabel =
    validRole === "admin"
      ? "Admin workspace"
      : validRole === "manager"
        ? "Manager workspace"
        : "Cashier workspace";

  return (
    <header className="-mx-3 -mt-3 sticky top-0 z-40 mb-5 border-b border-slate-800/90 bg-slate-950/90 px-3 pt-[env(safe-area-inset-top)] text-slate-100 shadow-sm backdrop-blur-xl sm:-mx-5 sm:-mt-4 sm:px-5 lg:-mx-8 lg:-mt-5 lg:px-8">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3">
        <Link
          aria-label="SS POS home"
          className="shrink-0 rounded-lg text-lg font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400 sm:text-xl"
          href="/"
        >
          SS<span className="text-blue-400">POS</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3" ref={menuRef}>
          <div className="relative">
            <button
              aria-expanded={activeMenu === "notifications"}
              aria-haspopup="dialog"
              aria-label="Notifications"
              className={`relative flex size-10 items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
                activeMenu === "notifications"
                  ? "border-blue-400/40 bg-blue-500/10 text-blue-200"
                  : "border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900"
              }`}
              onClick={() =>
                setOpenMenu((current) =>
                  current?.pathname === pathname &&
                  current.name === "notifications"
                    ? null
                    : { name: "notifications", pathname },
                )
              }
              type="button"
            >
              <Bell aria-hidden="true" size={18} />
            </button>
            {activeMenu === "notifications" && (
              <section
                aria-label="Notifications"
                className="absolute right-0 top-full z-50 mt-3 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl shadow-black/40"
                role="dialog"
              >
                <div className="border-b border-slate-800 px-4 py-3">
                  <h2 className="text-sm font-semibold text-white">
                    Notifications
                  </h2>
                </div>
                <div className="px-4 py-8 text-center">
                  <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-slate-800 text-slate-400">
                    <Bell aria-hidden="true" size={18} />
                  </span>
                  <p className="mt-3 text-sm font-medium text-slate-200">
                    You&apos;re all caught up
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    New notifications will appear here.
                  </p>
                </div>
              </section>
            )}
          </div>

          <div className="relative">
            <button
              aria-expanded={activeMenu === "account"}
              aria-haspopup="menu"
              aria-label="Open account menu"
              className={`flex h-10 items-center gap-2 rounded-full border p-1 pr-2.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 sm:gap-2.5 sm:pr-3 ${
                activeMenu === "account"
                  ? "border-blue-400/40 bg-blue-500/10"
                  : "border-slate-800 hover:border-slate-700 hover:bg-slate-900"
              }`}
              onClick={() =>
                setOpenMenu((current) =>
                  current?.pathname === pathname &&
                  current.name === "account"
                    ? null
                    : { name: "account", pathname },
                )
              }
              type="button"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-xs font-bold text-blue-200">
                {initials || <UserRound aria-hidden="true" size={16} />}
              </span>
              <span className="hidden max-w-28 truncate text-left text-xs font-medium text-slate-200 sm:block">
                {user.name || user.email}
              </span>
              <ChevronDown
                aria-hidden="true"
                className="hidden text-slate-500 sm:block"
                size={14}
              />
            </button>

            {activeMenu === "account" && (
              <div
                aria-label="Account options"
                className="absolute right-0 top-full z-50 mt-3 w-[min(19rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 py-1 shadow-2xl shadow-black/40"
                role="menu"
              >
                <div className="border-b border-slate-800 px-4 py-3.5">
                  <p className="truncate text-sm font-semibold text-white">
                    {user.name || "Account"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {user.email}
                  </p>
                  {validRole && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 px-2 py-1 text-[10px] font-semibold capitalize text-blue-200">
                      <BriefcaseBusiness aria-hidden="true" size={11} />
                      {validRole}
                    </p>
                  )}
                </div>

                {validRole && (
                  <div className="p-1.5">
                    <Link
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-200 transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-400"
                      href="/dashboard"
                      onClick={() => setOpenMenu(null)}
                      role="menuitem"
                    >
                      <BriefcaseBusiness
                        aria-hidden="true"
                        className="text-blue-300"
                        size={17}
                      />
                      {workspaceLabel}
                    </Link>
                    <Link
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-200 transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-400"
                      href="/customers"
                      onClick={() => setOpenMenu(null)}
                      role="menuitem"
                    >
                      <UsersRound
                        aria-hidden="true"
                        className="text-emerald-300"
                        size={17}
                      />
                      Customers
                    </Link>
                    {validRole === "admin" && (
                      <Link
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-200 transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-400"
                        href="/admin"
                        onClick={() => setOpenMenu(null)}
                        role="menuitem"
                      >
                        <ShieldCheck
                          aria-hidden="true"
                          className="text-violet-300"
                          size={17}
                        />
                        Admin panel
                      </Link>
                    )}
                  </div>
                )}

                <div className="border-t border-slate-800 pt-1">
                  <ThemeToggle />
                  <LogoutButton className="w-full px-4 py-2.5 text-left text-sm text-rose-300 transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-rose-400" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
