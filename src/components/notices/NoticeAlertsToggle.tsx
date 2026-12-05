'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, CheckCircle2, Info, Smartphone, X } from 'lucide-react';
import {
  detectClientEnv,
  disableNoticeNotifications,
  enableNoticeNotifications,
  getActivePushSubscription,
  getAlertsEnabledPref,
  type ClientEnvironmentInfo,
} from '@/lib/notifications/client';
import { Button } from '@/components/ui/button';

export const OPEN_NOTICE_ALERTS_POPUP_EVENT = 'jv-open-notice-alerts-popup';

interface NoticeAlertsToggleProps {
  variant?: 'popup' | 'compact';
  onRequestInstallHelp?: () => void;
}

export function NoticeAlertsToggle({
  variant = 'popup',
  onRequestInstallHelp,
}: NoticeAlertsToggleProps) {
  const [env, setEnv] = useState<ClientEnvironmentInfo | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [enabled, setEnabled] = useState(false);
  const [hasWebPush, setHasWebPush] = useState(false);
  const [busy, setBusy] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; hint?: string } | null>(null);

  useEffect(() => {
    let mounted = true;

    async function init() {
      const detected = await detectClientEnv();
      if (!mounted) return;
      setEnv(detected);

      if (!detected.supportsNotification) {
        setPermission('unsupported');
        setEnabled(false);
        return;
      }

      const perm = Notification.permission;
      setPermission(perm);

      const prefEnabled = getAlertsEnabledPref();
      const sub = await getActivePushSubscription();
      if (!mounted) return;

      const isCurrentlyActive = perm === 'granted' && (prefEnabled || Boolean(sub));
      setHasWebPush(Boolean(sub));
      setEnabled(isCurrentlyActive);

      // Inside the installed Notices app, automatically open the notification popup
      // only if notifications aren't enabled yet; otherwise keep the UI clean.
      if (variant === 'popup' && detected.isStandalone && !isCurrentlyActive && perm !== 'denied') {
        setPopupOpen(true);
      }
    }

    void init();

    const handleManualOpen = () => {
      setPopupOpen(true);
    };
    window.addEventListener(OPEN_NOTICE_ALERTS_POPUP_EVENT, handleManualOpen);

    return () => {
      mounted = false;
      window.removeEventListener(OPEN_NOTICE_ALERTS_POPUP_EVENT, handleManualOpen);
    };
  }, [variant]);

  async function handleEnable() {
    setBusy(true);
    setFeedback(null);
    try {
      const result = await enableNoticeNotifications();
      if (result.requiresIosInstall) {
        setFeedback({ text: result.message });
        if (onRequestInstallHelp) {
          setPopupOpen(false);
          onRequestInstallHelp();
        }
        return;
      }

      if (typeof window !== 'undefined' && 'Notification' in window) {
        setPermission(Notification.permission);
      }
      setEnabled(result.ok);
      setHasWebPush(result.mode === 'web-push');
      setFeedback({ text: result.message, hint: result.hint });
      if (result.ok && variant === 'popup') {
        window.setTimeout(() => setPopupOpen(false), 1200);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable() {
    setBusy(true);
    setFeedback(null);
    try {
      await disableNoticeNotifications();
      setEnabled(false);
      setHasWebPush(false);
      setFeedback({ text: 'Notice notifications turned off on this browser.' });
      if (variant === 'popup') {
        window.setTimeout(() => setPopupOpen(false), 900);
      }
    } finally {
      setBusy(false);
    }
  }

  if (variant === 'compact') {
    const isBlocked = permission === 'denied';
    return (
      <Button
        type="button"
        variant={enabled ? 'clouds' : 'outline'}
        size="sm"
        disabled={busy || isBlocked}
        onClick={enabled ? handleDisable : handleEnable}
        className="h-9 gap-1.5"
      >
        {enabled ? (
          <>
            <BellRing className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>Alerts On</span>
          </>
        ) : (
          <>
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isBlocked ? 'Alerts Blocked' : 'Notify Me'}</span>
          </>
        )}
      </Button>
    );
  }

  const needsIosInstall = Boolean(env?.requiresIosInstallForPush);
  const isBlocked = permission === 'denied';

  return (
    <>
      {/* Subtle compact pill trigger instead of a constant full-width banner */}
      <button
        type="button"
        onClick={() => setPopupOpen(true)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
          enabled
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            : 'border-[#438BC4]/35 bg-[#FFF8E7] text-[#12284B] hover:border-[#0055A0] hover:bg-[#8CC1E9]/25'
        }`}
      >
        {enabled ? (
          <>
            <BellRing className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>Alerts On</span>
          </>
        ) : (
          <>
            <Bell className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>{isBlocked ? 'Alerts Blocked' : 'Notice Alerts'}</span>
          </>
        )}
      </button>

      {/* Dismissible Notification On/Off Popup Modal */}
      {popupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="jv-notice-alerts-popup-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#12284B]/65 p-3 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setPopupOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#438BC4]/40 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 bg-[#12284B] p-4 text-white sm:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FFF8E7]">
                  {enabled ? (
                    <BellRing className="h-5 w-5 text-[#8CC1E9]" aria-hidden="true" />
                  ) : needsIosInstall ? (
                    <Smartphone className="h-5 w-5 text-[#FFF8E7]" aria-hidden="true" />
                  ) : (
                    <Bell className="h-5 w-5 text-[#FFF8E7]" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="jv-notice-alerts-popup-title"
                      className="font-editorial text-base font-bold text-white"
                    >
                      Notice Notifications
                    </h2>
                    {enabled && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {hasWebPush ? 'Push Active' : 'Active'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#8CC1E9]">
                    Instant alerts when new circulars are published
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPopupOpen(false)}
                aria-label="Close notification settings"
                className="cursor-pointer rounded-lg p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 p-4 text-sm text-[#12284B] sm:p-5">
              <p className="text-xs leading-relaxed text-[#12284B]/80">
                {needsIosInstall
                  ? 'On iPhone & iPad, add JV Notices to your Home Screen first, then open the installed app to turn on iOS push notifications.'
                  : isBlocked
                    ? 'Notifications are currently blocked in your browser settings. Allow notifications for this site from your browser address bar to turn alerts back on.'
                    : enabled
                      ? 'Notifications are enabled on this device. You will receive an instant alert whenever the school publishes a new notice.'
                      : 'Turn on browser notifications to receive instant device alerts whenever the Headmaster or School Admin publishes a new circular or urgent notice.'}
              </p>

              {feedback && (
                <div className="flex items-start gap-2 rounded-xl border border-[#438BC4]/25 bg-[#FFF8E7]/75 px-3 py-2.5 text-xs text-[#12284B]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <p className="font-medium">{feedback.text}</p>
                    {feedback.hint && <p className="text-[11px] text-[#0055A0]">{feedback.hint}</p>}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPopupOpen(false)}
                  className="text-xs text-[#12284B]/70"
                >
                  Close
                </Button>

                {enabled ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={handleDisable}
                    className="border-red-300 text-red-700 hover:bg-red-50"
                  >
                    <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{busy ? 'Turning Off...' : 'Turn Off Notifications'}</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy || isBlocked}
                    onClick={handleEnable}
                    className="bg-[#0055A0] text-white hover:bg-[#12284B]"
                  >
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {busy
                        ? 'Enabling...'
                        : needsIosInstall
                          ? 'How to Install on iOS'
                          : 'Turn On Notifications'}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
