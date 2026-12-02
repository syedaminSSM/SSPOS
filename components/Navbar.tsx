"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  ShoppingCart,
} from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";
import ThemeToggle from "@/components/ThemeToggle";
import useHydrated from "@/components/useHydrated";
import { authClient } from "@/lib/auth-client";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: "success" | "alert";
};

const initialNotifications: NotificationItem[] = [
  {
    id: "1",
    title: "Sale Finalized",
    message: "Invoice #INV-1024 was successfully completed.",
    time: "10 mins ago",
    read: false,
    type: "success",
  },
  {
    id: "2",
    title: "Low Stock Alert",
    message: "Parle-G Biscuits stock is below 10 units.",
    time: "1 hour ago",
    read: false,
    type: "alert",
  },
  {
    id: "3",
    title: "Sync Complete",
    message: "All offline sales synced with server database.",
    time: "3 hours ago",
    read: true,
    type: "success",
  },
  {
    id: "4",
    title: "Customer Payment",
    message: "Received ₹1,500 payment from Rahul Traders.",
    time: "Yesterday",
    read: true,
    type: "success",
  },
];

const navigation = [
  { href: "/", label: "Overview" },
  { href: "/sale", label: "Sales" },
  { href: "/dashboard", label: "Workspace" },
];

export default function Navbar() {
  const pathname = usePathname();
  const hasMounted = useHydrated();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);
  const { data: session, isPending } = authClient.useSession();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const userName = session?.user?.name || "User";
  const userEmail = session?.user?.email || "";
  const userInitials = userName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  function closeDropdowns() {
    setDropdownOpen(false);
    setNotifOpen(false);
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeDropdowns();
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function markAllAsRead() {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, read: true })),
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 text-slate-100 backdrop-blur">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
      >
        <Link className="shrink-0 text-xl font-bold tracking-tight text-white" href="/">
          SS<span className="text-blue-400">POS</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navigation.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-slate-800 text-white"
                    : "text-slate-400 hover:bg-slate-900 hover:text-white"
                }`}
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            );
          })}
          {hasMounted && session?.user?.appRole === "admin" && (
            <Link
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                pathname.startsWith("/admin")
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
              href="/admin"
            >
              Administration
            </Link>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!hasMounted || isPending ? (
            <span
              aria-label="Checking sign-in status"
              className="size-10 animate-pulse rounded-full bg-slate-800"
            />
          ) : session ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  aria-expanded={notifOpen}
                  aria-label="View notifications"
                  className="relative flex size-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                  onClick={() => {
                    setNotifOpen((open) => !open);
                    setDropdownOpen(false);
                  }}
                  type="button"
                >
                  <Bell aria-hidden="true" size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-md">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-800 bg-slate-900 py-2 shadow-2xl sm:w-96">
                    <div className="flex items-center justify-between border-b border-slate-800 px-4 pb-2.5">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-white">Notifications</p>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[11px] font-medium text-blue-400">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          className="text-xs text-blue-400 transition hover:text-blue-300"
                          onClick={markAllAsRead}
                          type="button"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 divide-y divide-slate-800/60 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">
                          No notifications yet
                        </div>
                      ) : (
                        notifications.map((notification) => {
                          const Icon =
                            notification.type === "success"
                              ? CheckCircle2
                              : AlertCircle;

                          return (
                            <div
                              className={`flex gap-3 px-4 py-3 transition hover:bg-slate-800/50 ${
                                notification.read ? "" : "bg-slate-800/20"
                              }`}
                              key={notification.id}
                            >
                              <Icon
                                aria-hidden="true"
                                className={`mt-0.5 shrink-0 ${
                                  notification.type === "success"
                                    ? "text-emerald-400"
                                    : "text-amber-400"
                                }`}
                                size={16}
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-medium text-white">
                                    {notification.title}
                                  </p>
                                  <span className="shrink-0 text-[10px] text-slate-500">
                                    {notification.time}
                                  </span>
                                </div>
                                <p className="text-xs leading-relaxed text-slate-400">
                                  {notification.message}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="relative" ref={dropdownRef}>
                <button
                  aria-expanded={dropdownOpen}
                  aria-label="User menu"
                  className="flex items-center gap-2 rounded-xl p-1 transition hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                  onClick={() => {
                    setDropdownOpen((open) => !open);
                    setNotifOpen(false);
                  }}
                  type="button"
                >
                  <span className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-blue-600 font-semibold text-white shadow-inner">
                    {session.user.image ? (
                      <Image
                        alt={userName}
                        className="size-full object-cover"
                        height={36}
                        src={session.user.image}
                        unoptimized
                        width={36}
                      />
                    ) : (
                      <span className="text-xs">{userInitials}</span>
                    )}
                  </span>
                  <span className="hidden max-w-36 truncate text-sm font-medium text-slate-200 lg:block">
                    {userName}
                  </span>
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-800 bg-slate-900 py-1.5 shadow-xl">
                    <div className="border-b border-slate-800 px-4 py-2.5">
                      <p className="truncate text-sm font-medium text-white">{userName}</p>
                      <p className="truncate text-xs text-slate-400">{userEmail}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
                        href="/dashboard"
                        onClick={closeDropdowns}
                      >
                        <LayoutDashboard aria-hidden="true" className="text-slate-400" size={16} />
                        Dashboard
                      </Link>
                      <Link
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
                        href="/sale"
                        onClick={closeDropdowns}
                      >
                        <ShoppingCart aria-hidden="true" className="text-slate-400" size={16} />
                        New sale
                      </Link>
                      {session.user.appRole === "admin" && (
                        <Link
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
                          href="/admin"
                          onClick={closeDropdowns}
                        >
                          <LayoutDashboard aria-hidden="true" className="text-slate-400" size={16} />
                          Administration
                        </Link>
                      )}
                    </div>
                    <div className="border-t border-slate-800 py-1">
                      <ThemeToggle />
                      <LogoutButton
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-red-400 transition hover:bg-slate-800 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-60"
                        onClick={closeDropdowns}
                      >
                        <LogOut aria-hidden="true" size={16} />
                        Log out
                      </LogoutButton>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                href="/login"
              >
                Log in
              </Link>
              <Link
                className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                href="/register"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
