import Link from "next/link";

const features = [
  {
    title: "Know what is in stock",
    description:
      "Keep product quantities organized and make low-stock items easier to spot.",
  },
  {
    title: "Keep sales moving",
    description:
      "Give your team a clear workspace for daily sales and store operations.",
  },
  {
    title: "One workspace for your team",
    description:
      "Bring managers, cashiers, and administrators into the same POS workflow.",
  },
];

export default function Hero() {
  return (
    <>
      <section className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">
              Point of sale, made clear
            </p>
            <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-6xl">
              Run your store with confidence.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
              Manage products, keep track of sales, and give your team a
              straightforward workspace for everyday retail operations.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                className="rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                href="/register"
              >
                Get started
              </Link>
              <Link
                className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
                href="/login"
              >
                Sign in
              </Link>
            </div>
          </div>

          <div
            aria-label="Example store dashboard summary"
            className="rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            role="img"
          >
            <div className="flex items-center justify-between border-b border-slate-700 pb-5">
              <div>
                <p className="text-sm text-slate-400">Store overview</p>
                <p className="mt-1 text-lg font-semibold">Today at a glance</p>
              </div>
              <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                All systems ready
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 py-6">
              <div className="rounded-xl bg-slate-800 p-4">
                <p className="text-sm text-slate-400">Sales</p>
                <p className="mt-2 text-2xl font-bold">$4,280</p>
                <p className="mt-1 text-xs text-emerald-300">Daily summary</p>
              </div>
              <div className="rounded-xl bg-slate-800 p-4">
                <p className="text-sm text-slate-400">Products</p>
                <p className="mt-2 text-2xl font-bold">1,248</p>
                <p className="mt-1 text-xs text-blue-300">In your catalog</p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="h-2 rounded-full bg-slate-700">
                <div className="h-2 w-3/4 rounded-full bg-blue-500" />
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Inventory overview</span>
                <span>Updated just now</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
        id="features"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-300">
            Built for daily operations
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            The essentials to keep your store moving
          </h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {features.map((feature, index) => (
            <article
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl shadow-black/10"
              key={feature.title}
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-blue-500/15 text-sm font-bold text-blue-200 ring-1 ring-inset ring-blue-400/20">
                0{index + 1}
              </span>
              <h3 className="mt-5 text-lg font-semibold text-white">
                {feature.title}
              </h3>
              <p className="mt-2 leading-7 text-slate-400">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-800 bg-slate-950/60" id="how-it-works">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <h2 className="text-2xl font-bold text-white">
              Ready to organize your store?
            </h2>
            <p className="mt-2 text-slate-400">
              Create an account and set up your team workspace.
            </p>
          </div>
          <Link
            className="inline-flex w-fit rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-400"
            href="/register"
          >
            Create your account
          </Link>
        </div>
      </section>
    </>
  );
}
