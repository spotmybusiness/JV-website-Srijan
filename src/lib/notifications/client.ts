'use client';

export type BrowserFamily =
  | 'brave'
  | 'chrome'
  | 'edge'
  | 'firefox'
  | 'safari'
  | 'samsung'
  | 'opera'
  | 'other';

export type ClientOS = 'ios' | 'android' | 'macos' | 'windows' | 'linux' | 'other';

export interface ClientEnvironmentInfo {
  browser: BrowserFamily;
  os: ClientOS;
  isStandalone: boolean;
  supportsNotification: boolean;
  supportsServiceWorker: boolean;
  supportsPushManager: boolean;
  canReceivePushWhenClosed: boolean;
  requiresIosInstallForPush: boolean;
}

export interface LatestNoticeItem {
  id: string;
  title: string;
  titleBn: string | null;
  body: string | null;
  category: string;
  referenceNo: string | null;
  publishedAt: string;
  url: string;
}

export const NOTICES_SW_URL = '/notices-sw.js';
export const NOTICES_SW_SCOPE = '/notices';
export const NOTICES_PWA_CACHE_STATE_URL = '/notices/__pwa_installed_state__';

const KEY_ALERTS_ENABLED = 'jv_notice_alerts_enabled';
const KEY_SEEN_IDS = 'jv_notice_seen_ids';
const KEY_BASELINE_TS = 'jv_notice_baseline_ts';
const KEY_PWA_INSTALLED = 'jv_notices_pwa_installed';

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const byMedia =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches;
  const byIos = nav.standalone === true;
  const byAndroidTwa = document.referrer.startsWith('android-app://');
  return Boolean(byMedia || byIos || byAndroidTwa);
}

export function detectOS(): ClientOS {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  const nav = navigator as Navigator & { maxTouchPoints?: number; platform?: string };
  const isIpadOs = nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1;
  if (/iphone|ipad|ipod/.test(ua) || isIpadOs) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/macintosh|mac os x/.test(ua)) return 'macos';
  if (/windows|win32|win64/.test(ua)) return 'windows';
  if (/linux/.test(ua)) return 'linux';
  return 'other';
}

export function detectBrowserSync(): BrowserFamily {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  const nav = navigator as Navigator & { brave?: unknown };
  if (nav.brave) return 'brave';
  if (ua.includes('edg/') || ua.includes('edga/') || ua.includes('edgios/')) return 'edge';
  if (ua.includes('samsungbrowser/')) return 'samsung';
  if (ua.includes('opr/') || ua.includes('opera/') || ua.includes('opios/')) return 'opera';
  if (ua.includes('firefox/') || ua.includes('fxios/')) return 'firefox';
  if (ua.includes('crios/') || (ua.includes('chrome/') && !ua.includes('edg/'))) return 'chrome';
  if (ua.includes('safari/') && !ua.includes('chrome/') && !ua.includes('crios/')) {
    return 'safari';
  }
  return 'other';
}

export async function detectClientEnv(): Promise<ClientEnvironmentInfo> {
  let browser = detectBrowserSync();
  const os = detectOS();
  const isStandalone = isRunningStandalone();

  if (typeof navigator !== 'undefined') {
    const nav = navigator as Navigator & { brave?: { isBrave?: () => Promise<boolean> } };
    if (nav.brave && typeof nav.brave.isBrave === 'function') {
      try {
        if (await nav.brave.isBrave()) {
          browser = 'brave';
        }
      } catch {
        // Ignore Brave API errors
      }
    }
  }

  const supportsNotification = typeof window !== 'undefined' && 'Notification' in window;
  const supportsServiceWorker =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const supportsPushManager = typeof window !== 'undefined' && 'PushManager' in window;

  const requiresIosInstallForPush = os === 'ios' && !isStandalone;
  const canReceivePushWhenClosed =
    supportsNotification &&
    supportsServiceWorker &&
    supportsPushManager &&
    !requiresIosInstallForPush;

  return {
    browser,
    os,
    isStandalone,
    supportsNotification,
    supportsServiceWorker,
    supportsPushManager,
    canReceivePushWhenClosed,
    requiresIosInstallForPush,
  };
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function waitForActiveServiceWorker(
  registration: ServiceWorkerRegistration,
  timeoutMs = 5000
): Promise<ServiceWorkerRegistration> {
  if (registration.active) {
    return registration;
  }

  const target = registration.installing || registration.waiting;
  if (!target) {
    return registration;
  }

  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, timeoutMs);
    const onStateChange = () => {
      if (target.state === 'activated' || target.state === 'redundant') {
        target.removeEventListener('statechange', onStateChange);
        window.clearTimeout(timer);
        resolve();
      }
    };
    target.addEventListener('statechange', onStateChange);
  });

  return registration;
}

export async function getNoticesSwRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register(NOTICES_SW_URL, {
      scope: NOTICES_SW_SCOPE,
      updateViaCache: 'none',
    });
    return await waitForActiveServiceWorker(registration);
  } catch {
    return null;
  }
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (typeof window === 'undefined' || !('PushManager' in window)) {
    return null;
  }
  const reg = await getNoticesSwRegistration();
  if (!reg) return null;
  try {
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export function getAlertsEnabledPref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(KEY_ALERTS_ENABLED) === '1';
  } catch {
    return false;
  }
}

export function setAlertsEnabledPref(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY_ALERTS_ENABLED, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota errors
  }
}

export function getSeenNoticeIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(KEY_SEEN_IDS);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

export function markNoticeAsSeen(id: string, publishedAt?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const seen = getSeenNoticeIds();
    seen.add(id);
    const trimmed = Array.from(seen).slice(-80);
    window.localStorage.setItem(KEY_SEEN_IDS, JSON.stringify(trimmed));

    if (publishedAt) {
      const ts = Date.parse(publishedAt);
      const prev = Number(window.localStorage.getItem(KEY_BASELINE_TS) || '0');
      if (!Number.isNaN(ts) && ts > prev) {
        window.localStorage.setItem(KEY_BASELINE_TS, String(ts));
      }
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getBaselineNoticeTimestamp(): number {
  if (typeof window === 'undefined') return 0;
  try {
    return Number(window.localStorage.getItem(KEY_BASELINE_TS) || '0');
  } catch {
    return 0;
  }
}

export async function syncNoticeBaseline(): Promise<LatestNoticeItem[]> {
  try {
    const res = await fetch('/api/notifications/latest', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; notices?: LatestNoticeItem[] };
    const list = Array.isArray(data.notices) ? data.notices : [];
    for (const item of list) {
      markNoticeAsSeen(item.id, item.publishedAt);
    }
    return list;
  } catch {
    return [];
  }
}

export interface EnableAlertsResult {
  ok: boolean;
  mode: 'web-push' | 'live-browser' | 'blocked';
  requiresIosInstall?: boolean;
  message: string;
  hint?: string;
}

export async function enableNoticeNotifications(): Promise<EnableAlertsResult> {
  const env = await detectClientEnv();

  if (env.requiresIosInstallForPush || !env.supportsNotification) {
    return {
      ok: false,
      mode: 'blocked',
      requiresIosInstall: env.os === 'ios',
      message:
        env.os === 'ios'
          ? 'Safari on iOS requires installing JV Notices to your Home Screen first before push notifications can be enabled.'
          : 'This browser does not support Web Notifications.',
    };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    setAlertsEnabledPref(false);
    return {
      ok: false,
      mode: 'blocked',
      message:
        'Notification permission is blocked in your browser. Allow notifications for this site from the address bar lock/settings icon.',
    };
  }

  setAlertsEnabledPref(true);
  await syncNoticeBaseline();

  const reg = await getNoticesSwRegistration();
  if (!reg || !env.supportsPushManager) {
    return {
      ok: true,
      mode: 'live-browser',
      message: 'Browser notifications enabled! You will be notified live whenever new notices arrive.',
    };
  }

  try {
    const cfgRes = await fetch('/api/notifications/config', { cache: 'no-store' });
    const cfg = (await cfgRes.json()) as {
      ok?: boolean;
      webPushReady?: boolean;
      vapidPublicKey?: string | null;
    };

    if (!cfg.webPushReady || !cfg.vapidPublicKey) {
      return {
        ok: true,
        mode: 'live-browser',
        message: 'Browser alerts enabled! Live notifications will pop up when new circulars publish.',
      };
    }

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(cfg.vapidPublicKey),
      });
    }

    const json = sub.toJSON();
    if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
      await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: json.endpoint,
          expirationTime: json.expirationTime ?? null,
          keys: {
            p256dh: json.keys.p256dh,
            auth: json.keys.auth,
          },
          browserFamily: env.browser,
          platform: env.os,
          isStandalone: env.isStandalone,
          sourcePath: typeof window !== 'undefined' ? window.location.pathname : '/notices',
        }),
      });

      return {
        ok: true,
        mode: 'web-push',
        message:
          'Push notifications enabled! New notices will arrive directly on your device even when the page is closed.',
      };
    }

    return {
      ok: true,
      mode: 'live-browser',
      message: 'Browser notifications enabled for new circulars.',
    };
  } catch {
    const braveHint =
      env.browser === 'brave'
        ? 'In Brave, enable "Use Google services for push messaging" in brave://settings/privacy to also receive push alerts when tabs are closed.'
        : 'Live alerts stay active while open; check browser push settings for background delivery.';

    return {
      ok: true,
      mode: 'live-browser',
      message: 'Browser notifications enabled while active!',
      hint: braveHint,
    };
  }
}

export async function disableNoticeNotifications(): Promise<void> {
  setAlertsEnabledPref(false);
  try {
    const sub = await getActivePushSubscription();
    if (sub) {
      await fetch('/api/notifications/subscribe', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
  } catch {
    // Ignore unsubscribe cleanup failures
  }
}

export async function showBrowserNotificationForNotice(notice: LatestNoticeItem): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const reg = await getNoticesSwRegistration();
  if (reg?.active) {
    reg.active.postMessage({
      type: 'SHOW_LOCAL_NOTICE',
      notice,
    });
    return;
  }

  try {
    const notif = new Notification(notice.title, {
      body: notice.body || 'New notice published on Jadavpur Vidyapith Notice Board.',
      icon: '/pwa/notices-icon-192.png?v=2',
      tag: `jv-notice-${notice.id}`,
    });
    notif.onclick = () => {
      window.focus();
      window.location.assign(notice.url || '/notices');
      notif.close();
    };
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
  }
}

export async function persistPwaInstalledFlag(installed: boolean): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (installed) {
      window.localStorage.setItem(KEY_PWA_INSTALLED, '1');
    } else {
      window.localStorage.removeItem(KEY_PWA_INSTALLED);
    }
  } catch {
    // Ignore localStorage failure
  }

  try {
    if ('caches' in window) {
      const cache = await window.caches.open('jv-notices-install-meta');
      if (installed) {
        await cache.put(
          NOTICES_PWA_CACHE_STATE_URL,
          new Response(JSON.stringify({ installed: true, ts: Date.now() }), {
            headers: { 'Content-Type': 'application/json' },
          })
        );
      } else {
        await cache.delete(NOTICES_PWA_CACHE_STATE_URL);
      }
    }
  } catch {
    // Ignore CacheStorage failure
  }
}

export async function readPwaInstalledFlag(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    if (window.localStorage.getItem(KEY_PWA_INSTALLED) === '1') {
      return true;
    }
  } catch {
    // Continue checking CacheStorage
  }

  try {
    if ('caches' in window) {
      const cache = await window.caches.open('jv-notices-install-meta');
      const match = await cache.match(NOTICES_PWA_CACHE_STATE_URL);
      if (match) return true;
    }
  } catch {
    // Ignore
  }

  return false;
}
