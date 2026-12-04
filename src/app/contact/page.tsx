import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import { SCHOOL_IDENTITY } from '@/lib/data/school-seed';

export const revalidate = 300;
export const metadata = { title: 'Contact & Directions' };

export default function ContactPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-[#438BC4]/25 bg-[#12284B] py-14 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#8CC1E9]">
            Campus Office • Kolkata 700032
          </p>
          <h1 className="mt-2 font-editorial text-4xl font-bold sm:text-5xl">
            Contact Jadavpur Vidyapith
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-[#438BC4]/25 bg-[#FFF8E7]/50 p-6">
            <h2 className="font-editorial text-2xl font-bold text-[#12284B]">
              School Office Details
            </h2>
            <div className="space-y-3 text-sm text-[#12284B]/85">
              <p className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                <span>{SCHOOL_IDENTITY.addressEn}</span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                <span>{SCHOOL_IDENTITY.phone}</span>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                <span>{SCHOOL_IDENTITY.email}</span>
              </p>
              <p className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                <span>Office Counter Hours: Monday – Friday, 11:00 AM – 2:30 PM IST</span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#438BC4]/25 bg-white p-6">
            <h2 className="font-editorial text-2xl font-bold text-[#12284B]">
              Resend Contact Form (Scheduled in Prompt 2)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#12284B]/75">
              Direct inquiry submission via Resend + server-side Zod validation will be enabled in
              Phase 1 Prompt 2. For immediate academic or admission inquiries, please visit the
              School Office counter or email {SCHOOL_IDENTITY.email}.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
