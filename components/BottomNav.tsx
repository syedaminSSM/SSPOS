"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Home, ShoppingCart, WalletCards } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import useHydrated from "@/components/useHydrated";

const navigation = [
  { label: "Home", href: "/", icon: Home },
  { label: "Sales", href: "/sale", icon: ShoppingCart },
  { label: "History", href: "/sales-history", icon: History },
  { label: "Credits", href: "/credit-history", icon: WalletCards },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const hasMounted = useHydrated();

  if (!hasMounted || !session?.user) return null;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] text-slate-100 shadow-[0_-8px_24px_rgba(2,6,23,0.2)] backdrop-blur-xl"
    >
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-stretch gap-2 px-3 sm:px-6 lg:px-8">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition sm:text-xs ${
                isActive
                  ? "text-blue-300"
                  : "text-slate-500 hover:text-slate-200"
              }`}
            >
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-full transition sm:h-9 sm:w-16 ${
                  isActive ? "bg-blue-500/15 text-blue-300" : ""
                }`}
              >
                <Icon
                  aria-hidden="true"
                  size={19}
                  strokeWidth={isActive ? 2.4 : 2}
                />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
