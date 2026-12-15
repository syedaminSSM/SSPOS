import { Suspense } from "react";
import CatalogManagement from "@/components/admin/CatalogManagement";

export default function CatalogPage() {
  return (
    <div className="min-h-[calc(100dvh-10rem)] px-1 pb-3 md:h-[calc(100dvh-10.75rem)] md:min-h-0 md:overflow-hidden">
      <main className="mx-auto flex max-w-7xl flex-col gap-4 px-3 pb-3 md:h-full md:min-h-0 md:overflow-hidden sm:px-6 lg:px-8">
        <header className="shrink-0 border-b border-slate-800 pb-3">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">
            Administration
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Catalog management
          </h1>
          <p className="mt-1 max-w-3xl text-sm leading-5 text-slate-400">
            Manage products, categories, sub-categories, and brands in one place.
            Images are stored on this server.
          </p>
        </header>
        <div className="md:h-full md:min-h-0 md:flex-1">
          <Suspense
            fallback={
              <div className="animate-pulse space-y-4">
                <div className="h-12 rounded-xl bg-slate-900" />
                <div className="h-96 rounded-2xl bg-slate-900" />
              </div>
            }
          >
            <CatalogManagement />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
