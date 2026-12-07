'use client';

import { useState } from 'react';
import { RollingNoticeTicker } from '@/components/layout/RollingNoticeTicker';
import { SiteNavbar } from '@/components/layout/SiteNavbar';
import { UrgentAlertRibbon } from '@/components/layout/UrgentAlertRibbon';
import type { TickerNoticeItem, UrgentAlertConfig } from '@/types/database';

export function SiteTopChrome({
  urgentAlert,
  tickerNotices,
}: {
  urgentAlert: UrgentAlertConfig;
  tickerNotices: TickerNoticeItem[];
}) {
  const [urgentDismissed, setUrgentDismissed] = useState(false);

  const urgentVisible = Boolean(urgentAlert.enabled && !urgentDismissed);
  const tickerVisible = tickerNotices.length > 0;

  const topOffsetClass =
    urgentVisible && tickerVisible
      ? 'top-[74px]'
      : urgentVisible || tickerVisible
        ? 'top-9'
        : 'top-0';

  return (
    <>
      <UrgentAlertRibbon
        alert={urgentAlert}
        onDismiss={() => setUrgentDismissed(true)}
      />
      <RollingNoticeTicker notices={tickerNotices} />
      <SiteNavbar topOffsetClass={topOffsetClass} />
    </>
  );
}
