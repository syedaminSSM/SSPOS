"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Receipt,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import useHydrated from "@/components/useHydrated";

const navigation = [
  {
    label: "Home",
    href: "/",
    icon: Home,
  },
  {
    label: "New Sale",
    href: "/sale",
    icon: ShoppingCart,
  },
  {
    label: "Workspace",
    href: "/dashboard",
    icon: Receipt,
  },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const hasMounted = useHydrated();

  const visibleNavigation =
    hasMounted && session?.user?.appRole === "admin"
      ? [...navigation, { href: "/admin", label: "Admin", icon: ShieldCheck }]
      : navigation;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-800 bg-slate-950/95 backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-lg items-stretch px-2 pb-[env(safe-area-inset-bottom)]">
        {visibleNavigation.map((item) => {
          const Icon = item.icon;

          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium transition ${
                isActive
                  ? "text-blue-300"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <div
                className={`flex h-8 w-10 items-center justify-center rounded-lg transition ${
                  isActive ? "bg-blue-500/15 text-blue-300" : ""
                }`}
              >
                <Icon aria-hidden="true" size={19} strokeWidth={isActive ? 2.4 : 2} />
              </div>

              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}