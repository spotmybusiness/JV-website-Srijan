'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import {
  addMediaQueryChangeListener,
  buildOpenInChromeIntentUrl,
  detectClientEnv,
  isRunningStandalone,
  type ClientEnvironmentInfo,
} from '@/lib/notifications/client';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const KEY_STAFF_PWA_INSTALLED = 'jv_staff_pwa_installed';
const STAFF_PWA_CACHE_URL = '/staff-portal/__pwa_installed_state__';

async function persistStaffPwaInstalled(installed: boolean): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (installed) {
      window.localStorage.setItem(KEY_STAFF_PWA_INSTALLED, '1');
    } else {
      window.localStorage.removeItem(KEY_STAFF_PWA_INSTALLED);
    }
  } catch {
    // Ignore storage failure
  }

  try {
    if ('caches' in window) {
      const cache = await window.caches.open('jv-staff-install-meta');
      if (installed) {
        await cache.put(
          STAFF_PWA_CACHE_URL,
          new Response(JSON.stringify({ installed: true, ts: Date.now() }), {
            headers: { 'Content-Type': 'application/json' },
          })
        );
      } else {
        await cache.delete(STAFF_PWA_CACHE_URL);
      }
    }
  } catch {
    // Ignore cache failure
  }
}

async function readStaffPwaInstalled(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    if (window.localStorage.getItem(KEY_STAFF_PWA_INSTALLED) === '1') {
      return true;
    }
  } catch {
    // Ignore
  }

  try {
    if ('caches' in window) {
      const cache = await window.caches.open('jv-staff-install-meta');
      const match = await cache.match(STAFF_PWA_CACHE_URL);
      if (match) return true;
    }
  } catch {
    // Ignore
  }
  return false;
}

export function StaffPwaInstallManager({
  variant = 'dashboard',
}: {
  variant?: 'login' | 'dashboard';
}) {
  const [status, setStatus] = useState<'checking' | 'installed' | 'not-installed'>('checking');
  const [popupOpen, setPopupOpen] = useState(false);
  const [env, setEnv] = useState<ClientEnvironmentInfo | null>(null);
  const [installing, setInstalling] = useState(false);
  const [hasNativePrompt, setHasNativePrompt] = useState(false);

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const closedForVisitRef = useRef(false);

  const openIfAllowed = useCallback(
    (nextStatus: 'not-installed' | 'installed') => {
      if (nextStatus !== 'not-installed') {
        setPopupOpen(false);
        return;
      }
      if (!closedForVisitRef.current && variant === 'dashboard') {
        setPopupOpen(true);
      }
    },
    [variant]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    let fallbackTimer: number | null = null;
    let promptReceived = false;

    if (isRunningStandalone()) {
      queueMicrotask(() => {
        if (cancelled) return;
        setStatus('installed');
        setPopupOpen(false);
        void persistStaffPwaInstalled(true);
      });
      return () => {
        cancelled = true;
      };
    }

    // Register isolated Staff Service Worker scoped strictly to /staff-portal
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/staff-sw.js', { scope: '/staff-portal' })
        .catch(() => {});
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      if (cancelled) return;
      promptReceived = true;
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      setHasNativePrompt(true);
      void persistStaffPwaInstalled(false);
      setStatus('not-installed');
      openIfAllowed('not-installed');
    };

    const handleAppInstalled = () => {
      if (cancelled) return;
      deferredPromptRef.current = null;
      setHasNativePrompt(false);
      void persistStaffPwaInstalled(true);
      setStatus('installed');
      setPopupOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const stopDisplayListener = addMediaQueryChangeListener('(display-mode: standalone)', () => {
      if (isRunningStandalone()) {
        void persistStaffPwaInstalled(true);
        setStatus('installed');
        setPopupOpen(false);
      }
    });

    async function evaluateInstallState() {
      const detected = await detectClientEnv();
      if (cancelled) return;
      setEnv(detected);

      if (detected.isStandalone) {
        await persistStaffPwaInstalled(true);
        if (!cancelled) {
          setStatus('installed');
          setPopupOpen(false);
        }
        return;
      }

      const isChromium =
        detected.browser === 'chrome' ||
        detected.browser === 'brave' ||
        detected.browser === 'edge' ||
        detected.browser === 'samsung' ||
        detected.browser === 'opera';

      fallbackTimer = window.setTimeout(async () => {
        if (cancelled || promptReceived) return;
        const storedInstalled = await readStaffPwaInstalled();
        if (cancelled) return;

        if (storedInstalled && isChromium) {
          setStatus('installed');
          setPopupOpen(false);
          return;
        }

        setStatus('not-installed');
        openIfAllowed('not-installed');
      }, isChromium ? 1300 : 300);
    }

    void evaluateInstallState();

    return () => {
      cancelled = true;
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      stopDisplayListener();
    };
  }, [openIfAllowed]);

  async function handleNativeInstall() {
    const promptEvent = deferredPromptRef.current;
    if (!promptEvent) return;
    setInstalling(true);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPromptRef.current = null;
        setHasNativePrompt(false);
        await persistStaffPwaInstalled(true);
        setStatus('installed');
        setPopupOpen(false);
      }
    } catch {
      // Ignore user cancel
    } finally {
      setInstalling(false);
    }
  }

  function handleDismiss() {
    closedForVisitRef.current = true;
    setPopupOpen(false);
  }

  if (status !== 'not-installed') {
    return null;
  }

  const os = env?.os ?? 'other';
  const browser = env?.browser ?? 'other';
  const isIos = os === 'ios';
  const isAndroid = os === 'android';
  const isInAppWebView = Boolean(env?.isInAppWebView);
  const chromeIntentUrl = buildOpenInChromeIntentUrl('/staff-portal/dashboard');

  return (
    <>
      {/* Persistent friendly install bar inside Staff / HM Portal */}
      {!popupOpen && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#438BC4]/40 bg-[#FFF8E7] px-4 py-3 text-sm text-[#12284B] shadow-xs">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/pwa/staff-icon-192.png?v=1"
              alt="HM Console Icon"
              className="h-10 w-10 shrink-0 rounded-xl border border-[#438BC4]/30 bg-white object-contain"
            />
            <div>
              <p className="font-bold text-[#12284B]">Install Headmaster Mobile App</p>
              <p className="text-xs text-[#12284B]/75">
                Add <strong>HM Console</strong> directly to your phone screen for 1-tap access.
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={() => {
              if (hasNativePrompt) {
                void handleNativeInstall();
              } else {
                closedForVisitRef.current = false;
                setPopupOpen(true);
              }
            }}
            disabled={installing}
            className="h-10 bg-[#0055A0] px-4 text-sm font-bold text-white hover:bg-[#12284B]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{installing ? 'Installing...' : 'Install HM App'}</span>
          </Button>
        </div>
      )}

      {/* Clean Senior-Friendly Install Modal */}
      {popupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="jv-staff-install-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#12284B]/75 p-3 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#438BC4]/40 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 bg-[#12284B] p-5 text-white">
              <div className="flex items-center gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/pwa/staff-icon-192.png?v=1"
                  alt="JV Headmaster Console Icon"
                  className="h-14 w-14 shrink-0 rounded-2xl border border-white/25 bg-white object-contain p-0.5"
                />
                <div>
                  <span className="inline-block rounded-full bg-[#0055A0] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
                    Private Staff App
                  </span>
                  <h2 id="jv-staff-install-title" className="mt-1 font-editorial text-xl font-bold">
                    Install HM Console
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Close install popup"
                className="cursor-pointer rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-sm text-[#12284B]">
              <p className="leading-relaxed text-[#12284B]/85">
                Save the <strong>Headmaster &amp; Admin Dashboard</strong> directly to your phone
                home screen — separate from the public Notice Board app.
              </p>

              {hasNativePrompt ? (
                <Button
                  type="button"
                  onClick={handleNativeInstall}
                  disabled={installing}
                  className="h-12 w-full bg-[#0055A0] text-base font-bold text-white hover:bg-[#12284B]"
                >
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                  <span>{installing ? 'Installing App...' : 'Tap Here to Install App'}</span>
                </Button>
              ) : isInAppWebView && isAndroid ? (
                <div className="space-y-3 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7] p-4">
                  <p className="font-bold text-[#12284B]">Open in Google Chrome First:</p>
                  <p className="text-xs leading-relaxed text-[#12284B]/80">
                    WhatsApp/in-app browsers cannot install apps. Tap the button below to open this
                    dashboard in Chrome, then tap <strong>Install HM App</strong>.
                  </p>
                  <a
                    href={chromeIntentUrl}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0055A0] px-4 text-sm font-bold text-white hover:bg-[#12284B]"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>Open in Google Chrome</span>
                  </a>
                </div>
              ) : isIos ? (
                <ol className="space-y-2.5 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7] p-4 text-sm">
                  <li className="flex items-start gap-2.5">
                    <Share className="mt-0.5 h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                    <span>
                      1. In Safari, tap the <strong>Share</strong> icon at the bottom.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <PlusSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                    <span>
                      2. Tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>, then tap{' '}
                      <strong>Add</strong>.
                    </span>
                  </li>
                </ol>
              ) : isAndroid ? (
                <div className="space-y-3 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7] p-4">
                  <p className="font-bold text-[#12284B]">2 Easy Steps on Android Phone:</p>
                  <ol className="space-y-2 text-sm text-[#12284B]/85">
                    <li className="flex items-start gap-2">
                      <MoreVertical className="mt-0.5 h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                      <span>
                        1. Tap the <strong>3 dots (&vellip;)</strong> at the top-right corner of{' '}
                        {browser === 'vivo' ? 'your browser' : 'Chrome'}.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <PlusSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#0055A0]" aria-hidden="true" />
                      <span>
                        2. Tap <strong>&ldquo;Add to home screen&rdquo;</strong> or{' '}
                        <strong>&ldquo;Install app&rdquo;</strong>.
                      </span>
                    </li>
                  </ol>
                  {env?.isAndroidOemBrowser && (
                    <a
                      href={chromeIntentUrl}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0055A0] px-4 text-xs font-bold text-white"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>Open in Google Chrome</span>
                    </a>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7] p-4 text-sm">
                  Click the <strong>Install</strong> icon in the right side of your browser&apos;s
                  address bar to save <strong>HM Console</strong> as a standalone app.
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={handleDismiss}
                className="h-11 w-full text-sm font-semibold"
              >
                Continue Without Installing
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
