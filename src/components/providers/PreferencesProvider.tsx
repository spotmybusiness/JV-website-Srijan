'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';

export type LanguageMode = 'en' | 'bn';
export type FontScale = 'sm' | 'md' | 'lg';

interface PreferencesContextValue {
  lang: LanguageMode;
  setLang: (lang: LanguageMode) => void;
  toggleLang: () => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);
const PREFS_EVENT = 'jv-preferences-change';

function subscribePreferences(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onStoreChange();
  window.addEventListener(PREFS_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(PREFS_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1] ?? '') : null;
}

function writePreferenceCookie(name: string, value: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
}

function notifyPreferencesChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PREFS_EVENT));
  }
}

function getLangSnapshot(): LanguageMode {
  if (typeof window === 'undefined') return 'en';
  const cookieVal = readCookie('jv_lang');
  const stored = window.localStorage.getItem('jv_lang');
  return cookieVal === 'bn' || stored === 'bn' ? 'bn' : 'en';
}

function getFontScaleSnapshot(): FontScale {
  if (typeof window === 'undefined') return 'md';
  const stored = window.localStorage.getItem('jv_font_scale');
  if (stored === 'sm' || stored === 'md' || stored === 'lg') return stored;
  return 'md';
}

function getHighContrastSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem('jv_high_contrast') === 'true';
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore<LanguageMode>(
    subscribePreferences,
    getLangSnapshot,
    () => 'en'
  );
  const fontScale = useSyncExternalStore<FontScale>(
    subscribePreferences,
    getFontScaleSnapshot,
    () => 'md'
  );
  const highContrast = useSyncExternalStore<boolean>(
    subscribePreferences,
    getHighContrastSnapshot,
    () => false
  );

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang === 'bn' ? 'bn' : 'en';
    html.dataset.lang = lang;
    html.dataset.fontScale = fontScale;
    html.dataset.highContrast = highContrast ? 'true' : 'false';
  }, [lang, fontScale, highContrast]);

  const setLang = useCallback((next: LanguageMode) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('jv_lang', next);
    }
    writePreferenceCookie('jv_lang', next);
    notifyPreferencesChanged();
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'bn' : 'en');
  }, [lang, setLang]);

  const setFontScale = useCallback((next: FontScale) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('jv_font_scale', next);
    }
    writePreferenceCookie('jv_font_scale', next);
    notifyPreferencesChanged();
  }, []);

  const setHighContrast = useCallback((next: boolean) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('jv_high_contrast', next ? 'true' : 'false');
    }
    writePreferenceCookie('jv_high_contrast', next ? 'true' : 'false');
    notifyPreferencesChanged();
  }, []);

  const resetPreferences = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('jv_lang', 'en');
      window.localStorage.setItem('jv_font_scale', 'md');
      window.localStorage.setItem('jv_high_contrast', 'false');
    }
    writePreferenceCookie('jv_lang', 'en');
    writePreferenceCookie('jv_font_scale', 'md');
    writePreferenceCookie('jv_high_contrast', 'false');
    notifyPreferencesChanged();
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        fontScale,
        setFontScale,
        highContrast,
        setHighContrast,
        resetPreferences,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
