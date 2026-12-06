'use client';

import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Database,
  HardDrive,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import type { SparkMediaStats } from '@/lib/firebase/media-content';
import { useDriveConnection } from '@/lib/drive/client';
import { formatFileSize } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export type UploadDestinationMode = 'drive' | 'spark';

interface GoogleDriveStorageSectionProps {
  sparkStats?: SparkMediaStats;
}

export function GoogleDriveStorageSection({ sparkStats }: GoogleDriveStorageSectionProps) {
  const drive = useDriveConnection();
  const isConnected = drive.status === 'connected';
  const isConnecting = drive.status === 'connecting';

  return (
    <div className="space-y-3 rounded-2xl border border-[#438BC4]/30 bg-gradient-to-r from-[#FFF8E7]/90 via-white to-[#8CC1E9]/15 p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isConnected ? 'bg-emerald-600 text-white' : 'bg-[#0055A0] text-white'
            }`}
          >
            <HardDrive className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#12284B]">
                Google Drive Storage (5 TB Cloud Integration)
              </h2>
              {isConnected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {drive.mode === 'server' ? 'Auto-Connected' : 'Connected'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#8CC1E9]/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0055A0]">
                  Zero Spark Storage Used
                </span>
              )}
            </div>

            {isConnected ? (
              <p className="mt-0.5 text-xs font-medium text-[#12284B]/80">
                Active Drive: <strong className="text-[#0055A0]">{drive.quotaSummary}</strong> —
                uploaded PDFs &amp; photos save directly to Google Drive and share links to the website.
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-[#12284B]/75">
                Connect your 5 TB Google Drive account once to upload Notices PDFs, Event photos, and
                Gallery images directly into Drive with automatic website link sharing.
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isConnected ? (
            <>
              {drive.mode === 'popup' && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isConnecting}
                    onClick={() => void drive.connect()}
                    className="h-9 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Switch Drive</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={drive.disconnect}
                    className="h-9 text-xs text-[#12284B]/70"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Disconnect</span>
                  </Button>
                </>
              )}
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={isConnecting}
              onClick={() => void drive.connect()}
              className="h-9 bg-[#0055A0] text-xs font-bold text-white hover:bg-[#12284B]"
            >
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isConnecting ? 'Connecting Drive...' : 'Connect 5 TB Google Drive'}</span>
            </Button>
          )}
        </div>
      </div>

      {drive.error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-900"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{drive.error}</span>
        </div>
      )}

      {sparkStats && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#438BC4]/15 pt-2.5 text-[11px] font-semibold text-[#12284B]/70">
          <span className="inline-flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-[#0055A0]" aria-hidden="true" />
            <span>
              Fallback Spark Firestore Storage: {formatFileSize(sparkStats.totalBytes)} / 1 GB used
            </span>
          </span>
          <span>Google Drive uploads consume 0 KB of Spark storage</span>
        </div>
      )}
    </div>
  );
}

interface UploadDestinationControlProps {
  mode: UploadDestinationMode;
  onModeChange: (mode: UploadDestinationMode) => void;
}

export function UploadDestinationControl({
  mode,
  onModeChange,
}: UploadDestinationControlProps) {
  const drive = useDriveConnection();
  const isConnected = drive.status === 'connected';
  const isConnecting = drive.status === 'connecting';

  return (
    <div className="space-y-2 rounded-xl border border-[#438BC4]/25 bg-white p-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#12284B]/75">
          Upload Destination
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onModeChange('drive')}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
              mode === 'drive'
                ? 'bg-[#0055A0] text-white shadow-xs'
                : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
            }`}
          >
            <Cloud className="h-3 w-3" aria-hidden="true" />
            <span>Google Drive (5 TB)</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('spark')}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
              mode === 'spark'
                ? 'bg-[#12284B] text-white shadow-xs'
                : 'border border-[#438BC4]/30 bg-slate-50 text-[#12284B] hover:border-[#0055A0]'
            }`}
          >
            <Database className="h-3 w-3" aria-hidden="true" />
            <span>Spark Firestore</span>
          </button>
        </div>
      </div>

      {mode === 'drive' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FFF8E7]/75 px-2.5 py-1.5 text-[11px]">
          {isConnected ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Saving to Drive ({drive.quota?.email || 'Connected'}) • Auto-shared link</span>
            </span>
          ) : (
            <>
              <span className="font-medium text-[#12284B]/80">
                Connect your 5 TB Google account (auto-prompts on publish if needed):
              </span>
              <button
                type="button"
                disabled={isConnecting}
                onClick={() => void drive.connect()}
                className="cursor-pointer rounded-md bg-[#0055A0] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#12284B] disabled:opacity-60"
              >
                {isConnecting ? 'Connecting...' : 'Connect Drive'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
