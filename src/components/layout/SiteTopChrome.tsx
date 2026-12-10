'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { RollingNoticeTicker } from '@/components/layout/RollingNoticeTicker';
import { SiteNavbar } from '@/components/layout/SiteNavbar';
import { isRunningStandalone } from '@/lib/notifications/client';
import type { TickerNoticeItem, UrgentAlertConfig } from '@/types/database';

export function SiteTopChrome({
  tickerNotices,
}: {
  urgentAlert?: UrgentAlertConfig;
  tickerNotices: TickerNoticeItem[];
}) {
  const pathname = usePathname();
  const [tickerDismissed, setTickerDismissed] = useState(false);
  const [hiddenInStaffApp, setHiddenInStaffApp] = useState(false);

  useEffect(() => {
    const inStaffRoute = pathname.startsWith('/staff-portal');
    if (!inStaffRoute) {
      queueMicrotask(() => setHiddenInStaffApp(false));
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const isStaffPwaParam = params.get('source') === 'staff-pwa';
    if (isStaffPwaParam) {
      try {
        window.sessionStorage.setItem('jv_staff_pwa_session', '1');
      } catch {
        // Ignore sessionStorage failure
      }
    }
    let hasStaffSessionFlag = false;
    try {
      hasStaffSessionFlag = window.sessionStorage.getItem('jv_staff_pwa_session') === '1';
    } catch {
      hasStaffSessionFlag = false;
    }

    if (isRunningStandalone() || isStaffPwaParam || hasStaffSessionFlag) {
      queueMicrotask(() => setHiddenInStaffApp(true));
    }
  }, [pathname]);

  if (hiddenInStaffApp) {
    return null;
  }

  const tickerVisible = tickerNotices.length > 0 && !tickerDismissed;
  const topOffsetClass = tickerVisible ? 'top-9' : 'top-0';

  return (
    <>
      <RollingNoticeTicker
        notices={tickerNotices}
        onDismiss={() => setTickerDismissed(true)}
      />
      <SiteNavbar topOffsetClass={topOffsetClass} />
    </>
  );
}
