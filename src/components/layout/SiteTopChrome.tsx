'use client';

import { useState } from 'react';
import { RollingNoticeTicker } from '@/components/layout/RollingNoticeTicker';
import { SiteNavbar } from '@/components/layout/SiteNavbar';
import type { TickerNoticeItem, UrgentAlertConfig } from '@/types/database';

export function SiteTopChrome({
  tickerNotices,
}: {
  urgentAlert?: UrgentAlertConfig;
  tickerNotices: TickerNoticeItem[];
}) {
  const [tickerDismissed, setTickerDismissed] = useState(false);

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
