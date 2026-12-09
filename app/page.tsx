import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CreditCard,
  Package,
  Receipt,
  ShoppingCart,
  Users,
  WalletCards,
} from "lucide-react";
import { requireRole } from "@/lib/role-guard";

const quickActions = [
  {
    title: "Transactions",
    description: "Create a new retail or wholesale bill",
    href: "/sale",
    icon: WalletCards,
  },
  {
    title: "Products",
    description: "Manage your products and stock",
    icon: Package,
  },
  {
    title: "Customers",
    description: "View customers and account balances",
    href: "/customers",
    icon: Users,
  },
  {
    title: "Sales",
    description: "View previous sale bills",
    icon: Receipt,
  },
];

const stats = [
  {
    label: "Today's Sales",
    value: "₹0.00",
  },
  {
    label: "Payments Received",
    value: "₹0.00",
  },
  {
    label: "Outstanding Credit",
    value: "₹0.00",
  },
];

async function HomeContent() {
  const session = await requireRole(["admin", "manager", "cashier"]);
  return (
    <main className="min-h-screen pb-24">
      {/* Header */}
      {/* <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div>
            <h1 className="text-xl font-bold tracking-tight">SS POS</h1>
            <p className="hidden text-xs text-slate-500 sm:block">
              Wholesale & Retail
            </p>
          </div>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold">
            A
          </div>
        </div>
      </header> */}

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Welcome */}
        <section className="mb-6">
          <p className="text-sm text-slate-400">
            Welcome back, {session.user.name}
          </p>

          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
            Business Overview
          </h2>
        </section>

        {/* Stats */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <p className="text-sm text-slate-400">{stat.label}</p>

              <p className="mt-2 text-2xl font-bold tracking-tight">
                {stat.value}
              </p>
            </div>
          ))}
        </section>

        {/* New Sale CTA */}
        <section className="mt-6">
          <Link
            href="/sale"
            className="flex min-h-16 items-center justify-between rounded-xl bg-white px-5 text-slate-950 transition hover:bg-slate-200 active:scale-[0.99]"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-950 text-white">
                <ShoppingCart size={21} />
              </div>

              <div>
                <p className="font-semibold">Create New Sale</p>
                <p className="text-sm text-slate-600">
                  Start a retail or wholesale bill
                </p>
              </div>
            </div>

            <ArrowRight size={20} />
          </Link>
        </section>

        {/* Quick actions */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Quick Actions</h3>

            <CreditCard size={19} className="text-slate-500" />
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              const className =
                "group rounded-xl border border-slate-800 bg-slate-900 p-4 transition hover:border-slate-700 hover:bg-slate-800 active:scale-[0.99]";

              return (
                <div
                  aria-disabled={!action.href}
                  className={`${className} ${action.href ? "" : "cursor-default opacity-75"}`}
                  key={action.title}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-slate-200 group-hover:bg-slate-700">
                    <Icon size={19} />
                  </div>

                  <h4 className="mt-4 font-semibold">{action.title}</h4>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {action.description}
                  </p>
                  {action.href ? (
                    <Link
                      className="mt-3 inline-flex text-xs font-semibold text-blue-300 hover:text-blue-200"
                      href={action.href}
                    >
                      Open workspace
                    </Link>
                  ) : (
                    <p className="mt-3 text-xs font-medium text-slate-500">
                      Coming soon
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent sales */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Recent Sales</h3>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <div className="flex min-h-24 items-center justify-center px-4">
              <div className="text-center">
                <Receipt
                  size={24}
                  className="mx-auto mb-2 text-slate-600"
                />

                <p className="text-sm text-slate-400">
                  No sales recorded yet
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  Completed sales will appear here
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Mobile navigation */}
      {/* <MobileBottomNav /> */}
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div
          aria-label="Loading business overview"
          className="mx-auto min-h-screen max-w-7xl animate-pulse space-y-4 p-4 sm:p-6"
        >
          <div className="h-20 rounded-xl bg-slate-900" />
          <div className="h-28 rounded-xl bg-slate-900" />
          <div className="h-56 rounded-xl bg-slate-900" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
