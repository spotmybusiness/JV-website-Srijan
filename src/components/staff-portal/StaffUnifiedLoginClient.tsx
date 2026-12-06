'use client';

import { useState } from 'react';
import { ShieldCheck, UserCheck } from 'lucide-react';
import { AdminFirebaseLoginClient } from '@/components/staff-portal/AdminFirebaseLoginClient';
import { HeadmasterGoogleLoginClient } from '@/components/staff-portal/HeadmasterGoogleLoginClient';

export type StaffLoginMode = 'headmaster' | 'admin';

interface StaffUnifiedLoginClientProps {
  initialMode: StaffLoginMode;
  firebaseConfigured: boolean;
  adminConfigured: boolean;
  missingEnvVars?: string[];
  allowedEmailHint?: string;
}

export function StaffUnifiedLoginClient({
  initialMode,
  firebaseConfigured,
  adminConfigured,
  missingEnvVars = [],
  allowedEmailHint,
}: StaffUnifiedLoginClientProps) {
  const [mode, setMode] = useState<StaffLoginMode>(initialMode);

  function switchMode(next: StaffLoginMode) {
    setMode(next);
    if (typeof window !== 'undefined') {
      const targetPath = next === 'admin' ? '/staff-portal/admin' : '/staff-portal';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    }
  }

  return (
    <div className="space-y-3">
      {/* Instant 0ms Role Switcher */}
      <div
        role="tablist"
        aria-label="Administration Login Type"
        className="mx-auto grid w-full max-w-md grid-cols-2 gap-1.5 rounded-2xl border border-white/25 bg-[#12284B]/90 p-1.5 shadow-lg"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'headmaster'}
          onClick={() => switchMode('headmaster')}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
            mode === 'headmaster'
              ? 'bg-[#FFF8E7] text-[#12284B] shadow-xs'
              : 'text-white/85 hover:bg-white/10 hover:text-white'
          }`}
        >
          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Headmaster</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'admin'}
          onClick={() => switchMode('admin')}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
            mode === 'admin'
              ? 'bg-[#FFF8E7] text-[#12284B] shadow-xs'
              : 'text-white/85 hover:bg-white/10 hover:text-white'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>School Admin</span>
        </button>
      </div>

      {mode === 'headmaster' ? (
        <HeadmasterGoogleLoginClient
          firebaseConfigured={firebaseConfigured}
          adminConfigured={adminConfigured}
          missingEnvVars={missingEnvVars}
          allowedEmailHint={allowedEmailHint}
          onSwitchToAdmin={() => switchMode('admin')}
        />
      ) : (
        <AdminFirebaseLoginClient
          firebaseConfigured={firebaseConfigured}
          adminConfigured={adminConfigured}
          missingEnvVars={missingEnvVars}
          onSwitchToHeadmaster={() => switchMode('headmaster')}
        />
      )}
    </div>
  );
}
