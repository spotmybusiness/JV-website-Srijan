'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, X } from 'lucide-react';
import {
  getAlertsEnabledPref,
  getBaselineNoticeTimestamp,
  getNoticesSwRegistration,
  getNotificationPermissionSafe,
  getSeenNoticeIds,
  markNoticeAsSeen,
  showBrowserNotificationForNotice,
  syncNoticeBaseline,
  type LatestNoticeItem,
} from '@/lib/notifications/client';

const POLL_INTERVAL_MS = 25000;

export function NoticePushWatcher() {
  const [liveToast, setLiveToast] = useState<LatestNoticeItem | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cancelled = false;
    let channel: BroadcastChannel | null = null;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel('jv-notice-alerts');
        channel.onmessage = (event: MessageEvent) => {
          const msg = event.data as { type?: string; notice?: LatestNoticeItem } | null;
          if (!msg || !msg.notice) return;
          if (msg.type === 'PUSH_RECEIVED' || msg.type === 'NOTICE_DISPATCHED') {
            markNoticeAsSeen(msg.notice.id, msg.notice.publishedAt);
            setLiveToast(msg.notice);
          }
        };
      } catch {
        channel = null;
      }
    }

    async function checkNewNotices() {
      if (cancelled) return;
      if (!getAlertsEnabledPref()) return;

      const permission = getNotificationPermissionSafe();

      try {
        const res = await fetch('/api/notifications/latest', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          notices?: LatestNoticeItem[];
        };
        const notices = Array.isArray(data.notices) ? data.notices : [];
        if (notices.length === 0) return;

        const baselineTs = getBaselineNoticeTimestamp();
        const seenIds = getSeenNoticeIds();

        // First-time baseline initialization avoids notifying historical circulars
        if (baselineTs === 0 && seenIds.size === 0) {
          for (const item of notices) {
            markNoticeAsSeen(item.id, item.publishedAt);
          }
          return;
        }

        const freshNotices = notices.filter((item) => {
          if (seenIds.has(item.id)) return false;
          const publishedTs = Date.parse(item.publishedAt);
          return !Number.isNaN(publishedTs) && publishedTs > baselineTs;
        });

        if (freshNotices.length === 0) return;

        const newest = freshNotices[0];
        for (const item of freshNotices) {
          markNoticeAsSeen(item.id, item.publishedAt);
        }

        if (channel) {
          try {
            channel.postMessage({ type: 'NOTICE_DISPATCHED', notice: newest });
          } catch {
            // Ignore channel post errors
          }
        }

        setLiveToast(newest);
        if (permission === 'granted') {
          await showBrowserNotificationForNotice(newest);
        }
      } catch {
        // Ignore transient network polling errors
      }
    }

    const syncBaselineIfEnabled = () => {
      if (!getAlertsEnabledPref()) return;
      if (getNotificationPermissionSafe() === 'granted') {
        void getNoticesSwRegistration();
      }
      if (getBaselineNoticeTimestamp() === 0 && getSeenNoticeIds().size === 0) {
        void syncNoticeBaseline();
      }
    };

    syncBaselineIfEnabled();

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkNewNotices();
      }
    }, POLL_INTERVAL_MS);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkNewNotices();
      }
    };

    const onAlertsPrefChanged = () => {
      syncBaselineIfEnabled();
    };

    window.addEventListener('focus', onFocusOrVisible);
    window.addEventListener('jv-notice-alerts-changed', onAlertsPrefChanged);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocusOrVisible);
      window.removeEventListener('jv-notice-alerts-changed', onAlertsPrefChanged);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      if (channel) {
        try {
          channel.close();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  if (!liveToast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-[#8CC1E9]/45 bg-[#12284B] p-4 text-white shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white p-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/pwa/notices-icon-192.png?v=2"
            alt="Jadavpur Vidyapith Crest"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
              New Notice Published
            </span>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              aria-label="Close notification banner"
              className="rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1 line-clamp-2 text-sm font-bold text-white">{liveToast.title}</p>
          {liveToast.titleBn && (
            <p className="font-bengali mt-0.5 line-clamp-1 text-xs text-[#8CC1E9]">
              {liveToast.titleBn}
            </p>
          )}
          <div className="mt-2.5 flex items-center gap-2">
            <Link
              href={liveToast.url || '/notices'}
              onClick={() => setLiveToast(null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFF8E7] px-3 py-1.5 text-xs font-bold text-[#12284B] hover:bg-[#8CC1E9]"
            >
              <span>Read Notice</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
