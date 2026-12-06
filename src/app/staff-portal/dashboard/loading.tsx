export default function StaffDashboardLoading() {
  return (
    <div className="min-h-screen bg-slate-50">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="h-3 w-56 animate-pulse rounded bg-white/20" />
          <div className="mt-2.5 h-8 w-80 animate-pulse rounded bg-white/25" />
        </div>
      </section>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
        <div className="h-24 animate-pulse rounded-2xl border border-[#438BC4]/20 bg-white" />
        <div className="h-20 animate-pulse rounded-2xl border border-[#438BC4]/20 bg-white" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl border border-[#438BC4]/20 bg-white lg:col-span-5" />
          <div className="h-96 animate-pulse rounded-2xl border border-[#438BC4]/20 bg-white lg:col-span-7" />
        </div>
      </div>
    </div>
  );
}
