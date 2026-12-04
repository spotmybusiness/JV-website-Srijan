'use client';

import { useEffect } from 'react';
import { Contrast, Globe, RotateCcw, Type, X } from 'lucide-react';
import { usePreferences, type FontScale } from '@/components/providers/PreferencesProvider';

interface AccessibilityDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function AccessibilityDrawer({ open, onClose }: AccessibilityDrawerProps) {
  const { lang, setLang, fontScale, setFontScale, highContrast, setHighContrast, resetPreferences } =
    usePreferences();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const fontScales: { id: FontScale; label: string; desc: string }[] = [
    { id: 'sm', label: 'A-', desc: 'Compact' },
    { id: 'md', label: 'A', desc: 'Default' },
    { id: 'lg', label: 'A+', desc: 'Large' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Accessibility and Language Controls"
      className="fixed inset-0 z-50 flex justify-end bg-[#12284B]/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-sm flex-col justify-between border-l border-[#438BC4]/30 bg-white p-6 text-[#12284B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-6">
          <div className="flex items-start justify-between border-b border-[#438BC4]/20 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#0055A0]">
                WCAG 2.1 AA Controls
              </p>
              <h2 className="mt-1 font-editorial text-xl font-bold text-[#12284B]">
                {lang === 'bn' ? 'পাঠযোগ্যতা ও ভাষা' : 'Reading & Language'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close accessibility drawer"
              className="rounded-lg border border-[#438BC4]/25 p-1.5 text-[#12284B] hover:bg-[#FFF8E7] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Text Size */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Type className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
              <span>{lang === 'bn' ? 'অক্ষরের আকার' : 'Text Size'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {fontScales.map((scale) => {
                const active = fontScale === scale.id;
                return (
                  <button
                    key={scale.id}
                    type="button"
                    onClick={() => setFontScale(scale.id)}
                    aria-pressed={active}
                    className={`rounded-xl border px-3 py-2.5 text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[#0055A0] bg-[#0055A0] text-white'
                        : 'border-[#438BC4]/30 bg-[#FFF8E7]/50 text-[#12284B] hover:border-[#0055A0]'
                    }`}
                  >
                    <div className="text-base font-bold">{scale.label}</div>
                    <div className="text-[11px] opacity-85">{scale.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* High Contrast */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Contrast className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
              <span>{lang === 'bn' ? 'উচ্চ বৈসাদৃশ্য' : 'High Contrast Mode'}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              onClick={() => setHighContrast(!highContrast)}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                highContrast
                  ? 'border-[#0055A0] bg-[#12284B] text-[#FFF8E7]'
                  : 'border-[#438BC4]/30 bg-white text-[#12284B] hover:bg-[#FFF8E7]/60'
              }`}
            >
              <span>{highContrast ? 'Enabled (High Contrast)' : 'Standard Institutional Palette'}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs ${
                  highContrast ? 'bg-[#8CC1E9] text-[#12284B]' : 'bg-[#8CC1E9]/25 text-[#12284B]'
                }`}
              >
                {highContrast ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Language Toggle */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Globe className="h-4 w-4 text-[#0055A0]" aria-hidden="true" />
              <span>{lang === 'bn' ? 'ওয়েবসাইটের ভাষা' : 'Display Language'}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'border-[#0055A0] bg-[#0055A0] text-white'
                    : 'border-[#438BC4]/30 bg-white text-[#12284B] hover:bg-[#FFF8E7]/60'
                }`}
              >
                English (EN)
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                aria-pressed={lang === 'bn'}
                className={`font-bengali rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  lang === 'bn'
                    ? 'border-[#0055A0] bg-[#0055A0] text-white'
                    : 'border-[#438BC4]/30 bg-white text-[#12284B] hover:bg-[#FFF8E7]/60'
                }`}
              >
                বাংলা (BN)
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-[#438BC4]/20 pt-4">
          <button
            type="button"
            onClick={resetPreferences}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#438BC4]/30 bg-[#FFF8E7] px-4 py-2.5 text-sm font-semibold text-[#12284B] transition-colors hover:bg-[#8CC1E9]/35 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{lang === 'bn' ? 'ডিফল্ট সেটিংস' : 'Reset Preferences'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
