import DonatePage from '@/app/donate/page';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Alumni Donation & Payment Confirmation',
  description:
    'Support Jadavpur Vidyapith (Estd. 1957). Scan the official QR code to contribute and submit your payment confirmation receipt.',
};

export default function AlumniDonatePage() {
  return <DonatePage />;
}
