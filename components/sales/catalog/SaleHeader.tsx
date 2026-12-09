type SaleHeaderProps = {
  userName: string;
};

export default function SaleHeader({ userName }: SaleHeaderProps) {
  return (
    <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
          Sales workspace
        </p>

        {/* <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          New Sale
        </h1> */}

        <p className="mt-1 text-sm text-slate-400">
          Welcome, {userName}. Select products to create a bill.
        </p>
      </div>

      <span className="mt-2 w-fit rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-400 sm:mt-0">
        Retail · Wholesale · Delivery pricing
      </span>
    </div>
  );
}