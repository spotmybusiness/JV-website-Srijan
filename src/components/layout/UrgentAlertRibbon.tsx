'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, X } from 'lucide-react';
import { usePreferences } from '@/components/providers/PreferencesProvider';
import type { UrgentAlertConfig } from '@/types/database';

export function UrgentAlertRibbon({
  alert,
  onDismiss,
}: {
  alert: UrgentAlertConfig;
  onDismiss?: () => void;
}) {
  const { lang } = usePreferences();
  const [dismissed, setDismissed] = useState(false);

  if (!alert.enabled || dismissed) {
    return null;
  }

  function handleDismiss() {
    setDismissed(true);
    onDismiss?.();
  }

  const text = lang === 'bn' && alert.message_bn ? alert.message_bn : alert.message_en;

  return (
    <div
      role="region"
      aria-label="Urgent School Notice"
      className="relative z-50 border-b border-[#8CC1E9]/30 bg-[#12284B] text-[#FFF8E7]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
        <Link
          href={alert.href || '/notices'}
          className="group flex min-w-0 flex-1 items-center gap-2.5 font-medium text-[#FFF8E7] transition-colors hover:text-[#8CC1E9]"
        >
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF8E7] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#12284B]">
            <AlertTriangle className="h-3 w-3 text-[#0055A0]" aria-hidden="true" />
            {lang === 'bn' ? 'জরুরি' : 'URGENT'}
          </span>
          <span className="truncate">{text}</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 text-[#8CC1E9] transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss urgent notice"
          className="shrink-0 rounded-md p-1 text-[#8CC1E9] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
