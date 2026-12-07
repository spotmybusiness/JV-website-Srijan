'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Compass,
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
  enableInAppLiveFallbackAlerts,
  enableNoticeNotifications,
  getNoticesSwRegistration,
  isRunningStandalone,
  persistPwaInstalledFlag,
  readPwaInstalledFlag,
  type ClientEnvironmentInfo,
} from '@/lib/notifications/client';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface NavigatorWithRelatedApps extends Navigator {
  getInstalledRelatedApps?: () => Promise<Array<{ id?: string; platform?: string; url?: string }>>;
}

type InstallStatus = 'checking' | 'installed' | 'not-installed';

export const OPEN_NOTICES_INSTALL_POPUP_EVENT = 'jv-open-notices-install-popup';

export function NoticesPwaManager() {
  const [status, setStatus] = useState<InstallStatus>('checking');
  const [popupOpen, setPopupOpen] = useState(false);
  const [env, setEnv] = useState<ClientEnvironmentInfo | null>(null);
  const [installing, setInstalling] = useState(false);
  const [notifyBusy, setNotifyBusy] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);
  const [notifySuccess, setNotifySuccess] = useState(true);
  const [notifyShowFallbackBtn, setNotifyShowFallbackBtn] = useState(false);
  const [hasNativePrompt, setHasNativePrompt] = useState(false);

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const closedForViewRef = useRef(false);

  const openIfAllowed = useCallback((nextStatus: InstallStatus) => {
    if (nextStatus !== 'not-installed') {
      setPopupOpen(false);
      return;
    }
    if (!closedForViewRef.current) {
      setPopupOpen(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    let fallbackTimer: number | null = null;
    let promptReceived = false;

    // 1. Only real standalone launch marks the PWA as installed (avoid false positives from shared ?source=pwa links)
    if (isRunningStandalone()) {
      queueMicrotask(() => {
        if (cancelled) return;
        setStatus('installed');
        setPopupOpen(false);
        void persistPwaInstalledFlag(true);
      });
      return () => {
        cancelled = true;
      };
    }

    // Ensure Notices Service Worker (scope: /notices) is registered for installability
    void getNoticesSwRegistration();

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      if (cancelled) return;
      promptReceived = true;
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      setHasNativePrompt(true);
      // Chromium only fires beforeinstallprompt when the web app is NOT currently installed
      void persistPwaInstalledFlag(false);
      setStatus('not-installed');
      openIfAllowed('not-installed');
    };

    const handleAppInstalled = () => {
      if (cancelled) return;
      deferredPromptRef.current = null;
      setHasNativePrompt(false);
      void persistPwaInstalledFlag(true);
      setStatus('installed');
      setPopupOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const handleManualOpenRequest = () => {
      if (isRunningStandalone()) return;
      closedForViewRef.current = false;
      setStatus((prev) => (prev === 'installed' ? 'installed' : 'not-installed'));
      setPopupOpen(true);
    };
    window.addEventListener(OPEN_NOTICES_INSTALL_POPUP_EVENT, handleManualOpenRequest);

    const stopDisplayModeListener = addMediaQueryChangeListener('(display-mode: standalone)', () => {
      if (isRunningStandalone()) {
        void persistPwaInstalledFlag(true);
        setStatus('installed');
        setPopupOpen(false);
      }
    });

    async function evaluateInstallState() {
      const detectedEnv = await detectClientEnv();
      if (cancelled) return;
      setEnv(detectedEnv);

      if (detectedEnv.isStandalone) {
        await persistPwaInstalledFlag(true);
        if (!cancelled) {
          setStatus('installed');
          setPopupOpen(false);
        }
        return;
      }

      // 2. Native getInstalledRelatedApps check (Chrome / Edge / Brave on Android & Desktop)
      const navWithApps = navigator as NavigatorWithRelatedApps;
      if (typeof navWithApps.getInstalledRelatedApps === 'function') {
        try {
          const relatedApps = await navWithApps.getInstalledRelatedApps();
          if (relatedApps.length > 0 && !promptReceived) {
            await persistPwaInstalledFlag(true);
            if (!cancelled) {
              setStatus('installed');
              setPopupOpen(false);
            }
            return;
          }
        } catch {
          // Ignore unsupported getInstalledRelatedApps errors
        }
      }

      // 3. Give Chromium a brief window to emit beforeinstallprompt on slower mobile CPUs
      const isChromium =
        detectedEnv.browser === 'chrome' ||
        detectedEnv.browser === 'brave' ||
        detectedEnv.browser === 'edge' ||
        detectedEnv.browser === 'samsung' ||
        detectedEnv.browser === 'opera';

      const waitMs = isChromium ? 1500 : 250;

      fallbackTimer = window.setTimeout(async () => {
        if (cancelled) return;
        if (promptReceived) return;

        // If previously installed via appinstalled AND Chromium didn't emit beforeinstallprompt,
        // keep popup blocked automatically. Otherwise (not installed), ALWAYS show popup!
        const storedInstalled = await readPwaInstalledFlag();
        if (cancelled) return;

        if (storedInstalled && isChromium) {
          setStatus('installed');
          setPopupOpen(false);
          return;
        }

        setStatus('not-installed');
        openIfAllowed('not-installed');
      }, waitMs);
    }

    void evaluateInstallState();

    return () => {
      cancelled = true;
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener(OPEN_NOTICES_INSTALL_POPUP_EVENT, handleManualOpenRequest);
      stopDisplayModeListener();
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
        await persistPwaInstalledFlag(true);
        setStatus('installed');
        setPopupOpen(false);
      }
    } catch {
      // Ignore user-cancelled install prompt errors
    } finally {
      setInstalling(false);
    }
  }

  async function handleEnableAlertsFromPopup() {
    setNotifyBusy(true);
    setNotifyMsg(null);
    setNotifyShowFallbackBtn(false);
    try {
      const res = await enableNoticeNotifications();
      setNotifySuccess(res.ok);
      setNotifyShowFallbackBtn(!res.ok);
      setNotifyMsg(res.hint ? `${res.message} ${res.hint}` : res.message);
    } finally {
      setNotifyBusy(false);
    }
  }

  async function handleEnableInAppLiveFromPopup() {
    setNotifyBusy(true);
    try {
      const res = await enableInAppLiveFallbackAlerts();
      setNotifySuccess(res.ok);
      setNotifyShowFallbackBtn(false);
      setNotifyMsg(res.message);
    } finally {
      setNotifyBusy(false);
    }
  }

  function handleDismissForCurrentVisit() {
    closedForViewRef.current = true;
    setPopupOpen(false);
  }

  if (status === 'installed' || status === 'checking') {
    return null;
  }

  const os = env?.os ?? 'other';
  const browser = env?.browser ?? 'other';
  const isIos = os === 'ios';
  const isAndroid = os === 'android';
  const isInAppWebView = Boolean(env?.isInAppWebView);
  const isAndroidOemBrowser = Boolean(env?.isAndroidOemBrowser);
  const isSafariMac = os === 'macos' && browser === 'safari';
  const isFirefoxDesktop = browser === 'firefox' && !isAndroid && !isIos;
  const isFirefoxAndroid = browser === 'firefox' && isAndroid;
  const chromeIntentUrl = buildOpenInChromeIntentUrl('/notices');

  const friendlyBrowserName =
    browser === 'brave'
      ? 'Brave'
      : browser === 'edge'
        ? 'Edge'
        : browser === 'samsung'
          ? 'Samsung Internet'
          : browser === 'opera'
            ? 'Opera'
            : browser === 'vivo'
              ? 'Vivo Browser'
              : browser === 'miui'
                ? 'Mi Browser'
                : browser === 'heytap'
                  ? 'Phone Browser'
                  : browser === 'uc'
                    ? 'UC Browser'
                    : browser === 'huawei'
                      ? 'Huawei Browser'
                      : browser === 'webview'
                        ? 'In-App Browser'
                        : 'Chrome';

  return (
    <>
      {/* Persistent non-installed quick trigger pill so user can always open installer on /notices */}
      {!popupOpen && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/75 px-4 py-2.5 text-xs text-[#12284B]">
          <div className="flex items-center gap-2 font-medium">
            <Smartphone className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
            <span>
              Install <strong>JV Notices</strong> as a standalone Notice Board app on this device.
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              closedForViewRef.current = false;
              setPopupOpen(true);
            }}
            className="h-8 bg-[#0055A0] text-white hover:bg-[#12284B]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Install Notices App</span>
          </Button>
        </div>
      )}

      {/* Install Modal Popup — shown whenever Notice App is not installed */}
      {popupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="jv-notices-install-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#12284B]/70 p-3 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#438BC4]/40 bg-white shadow-2xl">
            {/* Branded Top Bar */}
            <div className="flex items-start justify-between gap-3 bg-[#12284B] p-4 text-white sm:p-5">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/pwa/notices-icon-192.png?v=2"
                  alt="Jadavpur Vidyapith Notices App Icon"
                  className="h-12 w-12 shrink-0 rounded-xl border border-white/20 bg-white object-contain p-1"
                />
                <div>
                  <span className="inline-block rounded-full bg-[#0055A0] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#8CC1E9]">
                    Notice Board Web App
                  </span>
                  <h2 id="jv-notices-install-title" className="mt-1 font-editorial text-lg font-bold">
                    Install JV Notices
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissForCurrentVisit}
                aria-label="Close install popup"
                className="rounded-lg p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="space-y-4 p-4 text-sm text-[#12284B] sm:p-5">
              <p className="text-xs leading-relaxed text-[#12284B]/80">
                Add the <strong>Jadavpur Vidyapith Notice Board</strong> directly to your device
                for one-tap circular access and instant new-notice notifications. Only the Notice
                Board is installed.
              </p>

              {/* Browser-Specific Install Instructions / One-Click Action */}
              {hasNativePrompt ? (
                <div className="space-y-2.5 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/65 p-3.5">
                  <p className="text-xs font-semibold text-[#12284B]">
                    Your browser ({friendlyBrowserName}) is ready for instant installation:
                  </p>
                  <Button
                    type="button"
                    onClick={handleNativeInstall}
                    disabled={installing}
                    className="w-full bg-[#0055A0] text-white hover:bg-[#12284B]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>{installing ? 'Installing App...' : 'Install Notices Web App'}</span>
                  </Button>
                </div>
              ) : isInAppWebView ? (
                <div className="space-y-2.5 rounded-xl border border-[#438BC4]/35 bg-[#FFF8E7]/80 p-3.5 text-xs">
                  <p className="font-bold text-[#12284B]">
                    Opened inside an In-App Browser (WhatsApp / Facebook / Instagram)
                  </p>
                  <p className="leading-relaxed text-[#12284B]/85">
                    In-app browsers block app installation and push alerts. Open this page in{' '}
                    <strong>Google Chrome</strong>, then tap <strong>Install</strong> or{' '}
                    <strong>Chrome Menu (&vellip;) &rarr; Add to home screen</strong>:
                  </p>
                  {isAndroid && (
                    <a
                      href={chromeIntentUrl}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0055A0] px-3 py-2 text-xs font-bold text-white hover:bg-[#12284B]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open in Google Chrome</span>
                    </a>
                  )}
                </div>
              ) : isIos ? (
                <div className="space-y-2.5 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/70 p-3.5 text-xs">
                  <p className="font-bold text-[#12284B]">
                    Install on iPhone / iPad ({browser === 'safari' ? 'Safari iOS' : 'iOS Browser'}):
                  </p>
                  <ol className="space-y-2 text-[#12284B]/85">
                    <li className="flex items-start gap-2">
                      <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                      <span>
                        1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar
                        {browser !== 'safari' ? ' (open this page in Safari if missing)' : ''}.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <PlusSquare
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]"
                        aria-hidden="true"
                      />
                      <span>
                        2. Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>,
                        then tap <strong>Add</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <BellRing
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]"
                        aria-hidden="true"
                      />
                      <span>
                        3. Open <strong>JV Notices</strong> from your Home Screen to enable iOS push
                        notifications.
                      </span>
                    </li>
                  </ol>
                </div>
              ) : isSafariMac ? (
                <div className="space-y-2 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/70 p-3.5 text-xs">
                  <p className="font-bold text-[#12284B]">Install on Safari (macOS):</p>
                  <p className="leading-relaxed text-[#12284B]/85">
                    In Safari&apos;s top menu bar, click <strong>File &rarr; Add to Dock&hellip;</strong> (or click the{' '}
                    <strong>Share</strong> icon &rarr; <strong>Add to Dock</strong>) to install the standalone Notice Board app.
                  </p>
                </div>
              ) : isFirefoxAndroid ? (
                <div className="space-y-2 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/70 p-3.5 text-xs">
                  <p className="font-bold text-[#12284B]">Install on Firefox for Android:</p>
                  <div className="flex items-start gap-2 text-[#12284B]/85">
                    <MoreVertical className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                    <span>
                      Tap Firefox&apos;s <strong>Menu (&vellip;)</strong> icon and choose{' '}
                      <strong>&ldquo;Install&rdquo;</strong> or{' '}
                      <strong>&ldquo;Add app to Home screen&rdquo;</strong>.
                    </span>
                  </div>
                </div>
              ) : isFirefoxDesktop ? (
                <div className="space-y-2 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/70 p-3.5 text-xs">
                  <p className="font-bold text-[#12284B]">Using Firefox Desktop:</p>
                  <p className="leading-relaxed text-[#12284B]/85">
                    Firefox Desktop does not include a built-in site installer without a PWA add-on.
                    Right-click this tab and choose <strong>Pin Tab</strong> for instant access,
                    or open this page in Chrome/Brave/Edge to install as a desktop app. You can
                    still enable <strong>Firefox Desktop Push Notifications</strong> below!
                  </p>
                </div>
              ) : isAndroid ? (
                <div className="space-y-2.5 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/70 p-3.5 text-xs">
                  <p className="font-bold text-[#12284B]">
                    Install via {friendlyBrowserName} (All Android Versions):
                  </p>
                  <ol className="space-y-1.5 leading-relaxed text-[#12284B]/85">
                    <li className="flex items-start gap-2">
                      <MoreVertical
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]"
                        aria-hidden="true"
                      />
                      <span>
                        1. Tap the built-in browser menu (<strong>&vellip;</strong> at top-right in
                        Chrome, or <strong>&equiv;</strong> menu at bottom in Vivo/phone browser).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <PlusSquare
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]"
                        aria-hidden="true"
                      />
                      <span>
                        2. Tap <strong>&ldquo;Add to home screen&rdquo;</strong> or{' '}
                        <strong>&ldquo;Install app&rdquo;</strong>, then confirm{' '}
                        <strong>Install / Add</strong>.
                      </span>
                    </li>
                  </ol>
                  {isAndroidOemBrowser && (
                    <div className="border-t border-[#438BC4]/25 pt-2">
                      <p className="mb-1.5 text-[11px] font-medium text-[#12284B]/80">
                        Not seeing the option in {friendlyBrowserName}? Use Google Chrome instead:
                      </p>
                      <a
                        href={chromeIntentUrl}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0055A0] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#12284B]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open in Google Chrome</span>
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7]/70 p-3.5 text-xs">
                  <p className="font-bold text-[#12284B]">
                    Install in {friendlyBrowserName}:
                  </p>
                  <div className="flex items-start gap-2 text-[#12284B]/85">
                    <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#0055A0]" aria-hidden="true" />
                    <span>
                      Click the Install icon on the right edge of your address bar, or open the
                      browser menu &rarr; Cast, save, and share / Apps &rarr; Install JV Notices.
                    </span>
                  </div>
                </div>
              )}

              {/* Direct Browser Notification Opt-In from Popup (Non-iOS Safari tab) */}
              {!isIos && (
                <div className="rounded-xl border border-[#438BC4]/25 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-[#12284B]">
                      <BellRing className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
                      <span>Enable New Notice Alerts</span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={notifyBusy}
                      onClick={handleEnableAlertsFromPopup}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      {notifyBusy ? 'Enabling...' : 'Allow'}
                    </Button>
                  </div>
                  {notifyMsg && (
                    <div className="mt-2 space-y-2">
                      <p
                        className={`flex items-start gap-1.5 text-[11px] font-medium ${
                          notifySuccess ? 'text-[#0055A0]' : 'text-amber-900'
                        }`}
                      >
                        {notifySuccess ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                        )}
                        <span>{notifyMsg}</span>
                      </p>
                      {notifyShowFallbackBtn && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={notifyBusy}
                          onClick={handleEnableInAppLiveFromPopup}
                          className="h-7 w-full border-[#0055A0]/40 bg-white text-[11px] font-bold text-[#0055A0] hover:bg-[#FFF8E7]"
                        >
                          Use In-App Live Notice Banner Instead
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleDismissForCurrentVisit}
                  className="text-xs text-[#12284B]/70"
                >
                  Continue in Browser
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
