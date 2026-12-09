import { DonationPortalClient } from '@/components/donate/DonationPortalClient';
import { getDonationQrConfig } from '@/lib/firebase/alumni-donations';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Donate & Payment Confirmation',
  description:
    'Support Jadavpur Vidyapith (Estd. 1957). Scan the official QR code to contribute and submit your payment confirmation receipt.',
};

export default async function DonatePage() {
  const qrConfig = await getDonationQrConfig();

  return (
    <div className="bg-slate-50/70">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Institutional Development &amp; Alumni Giving
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Support Jadavpur Vidyapith
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FFF8E7]/85 sm:text-base">
            Contribute toward student scholarships, science laboratories, library enrichment, and
            campus heritage preservation using the official QR counter below.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <DonationPortalClient qrConfig={qrConfig} />
      </section>
    </div>
  );
}
