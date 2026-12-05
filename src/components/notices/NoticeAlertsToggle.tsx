'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, BellRing, CheckCircle2, Info, Smartphone } from 'lucide-react';
import {
  detectClientEnv,
  disableNoticeNotifications,
  enableNoticeNotifications,
  getActivePushSubscription,
  getAlertsEnabledPref,
  type ClientEnvironmentInfo,
} from '@/lib/notifications/client';
import { Button } from '@/components/ui/button';

interface NoticeAlertsToggleProps {
  variant?: 'banner' | 'compact';
  onRequestInstallHelp?: () => void;
}

export function NoticeAlertsToggle({
  variant = 'banner',
  onRequestInstallHelp,
}: NoticeAlertsToggleProps) {
  const [env, setEnv] = useState<ClientEnvironmentInfo | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [enabled, setEnabled] = useState(false);
  const [hasWebPush, setHasWebPush] = useState(false);
  const [busy, setBusy] = useState(false);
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
      setHasWebPush(Boolean(sub));
      setEnabled(perm === 'granted' && (prefEnabled || Boolean(sub)));
    }
    void init();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleEnable() {
    setBusy(true);
    setFeedback(null);
    try {
      const result = await enableNoticeNotifications();
      if (result.requiresIosInstall) {
        setFeedback({ text: result.message });
        if (onRequestInstallHelp) {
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
      setFeedback({ text: 'Notice notifications paused on this browser.' });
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
    <div className="rounded-2xl border border-[#438BC4]/30 bg-gradient-to-r from-[#12284B] via-[#12284B] to-[#0055A0] p-4 text-white shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FFF8E7]">
            {enabled ? (
              <BellRing className="h-5 w-5 text-[#8CC1E9]" aria-hidden="true" />
            ) : needsIosInstall ? (
              <Smartphone className="h-5 w-5 text-[#FFF8E7]" aria-hidden="true" />
            ) : (
              <Bell className="h-5 w-5 text-[#FFF8E7]" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-white sm:text-base">
                Instant Notice Browser Notifications
              </h2>
              {enabled && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {hasWebPush ? 'Push Active' : 'Active'}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#FFF8E7]/85">
              {needsIosInstall
                ? 'Install JV Notices to your iPhone/iPad Home Screen first, then turn on push alerts directly from the app.'
                : isBlocked
                  ? 'Notifications are blocked in your browser site settings. Allow notifications in browser permissions to receive notice alerts.'
                  : 'Get notified immediately on your device whenever Headmaster or School Admin publishes a new circular or urgent notice.'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {enabled ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={handleDisable}
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Turn Off Alerts</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={busy || isBlocked}
              onClick={handleEnable}
              className="bg-[#FFF8E7] text-[#12284B] hover:bg-[#8CC1E9]"
            >
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {busy
                  ? 'Enabling...'
                  : needsIosInstall
                    ? 'How to Enable on iOS'
                    : 'Enable Notice Alerts'}
              </span>
            </Button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-[#FFF8E7]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8CC1E9]" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-medium">{feedback.text}</p>
            {feedback.hint && <p className="text-[11px] text-[#8CC1E9]">{feedback.hint}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
