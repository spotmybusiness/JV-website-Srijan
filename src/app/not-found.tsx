import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-white px-4 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#0055A0]">404 • Page Not Found</p>
      <h1 className="mt-3 font-editorial text-4xl font-bold text-[#12284B] sm:text-5xl">
        We couldn&apos;t find that page.
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#12284B]/75">
        If you followed a legacy `.aspx` bookmark, head back to our Campus Tour or Official Portal.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-[#0055A0] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#12284B]"
        >
          Back to Homepage
        </Link>
        <Link
          href="/portal"
          className="rounded-xl border border-[#438BC4]/35 bg-[#FFF8E7] px-5 py-2.5 text-sm font-bold text-[#12284B] hover:bg-[#8CC1E9]"
        >
          Official Portal
        </Link>
      </div>
    </div>
  );
}
