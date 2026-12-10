import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isMobile, install } = usePWAInstall();
  const [guideMode, setGuideMode] = useState<'ios' | 'android' | null>(null);

  if (isInstalled || !isMobile) {
    return null;
  }

  // Native Chromium / Android / Desktop install prompt available
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="Install Water Sort Puzzle app"
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 font-medium text-[#F4F7FF] transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 ${
          compact ? 'h-10 px-2.5 text-xs sm:h-11 sm:px-3.5 sm:text-sm' : 'min-h-[44px] px-4 py-2 text-sm'
        }`}
      >
        <Download className="h-4 w-4 text-sky-400 shrink-0" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
    );
  }

  // iOS / iPadOS Safari (no beforeinstallprompt support in WebKit)
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setGuideMode('ios')}
          aria-label="Install instructions for iPhone or iPad"
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 font-medium text-[#F4F7FF] transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 ${
            compact ? 'h-10 px-2.5 text-xs sm:h-11 sm:px-3.5 sm:text-sm' : 'min-h-[44px] px-4 py-2 text-sm'
          }`}
        >
          <Download className="h-4 w-4 text-sky-400 shrink-0" />
          <span>{compact ? 'Install' : 'Install on iOS'}</span>
        </button>

        {guideMode === 'ios' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#1D2030] p-6 text-[#F4F7FF] shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Share className="h-5 w-5 text-sky-400 shrink-0" />
                  <h3 className="text-base font-semibold sm:text-lg">Install on iPhone / iPad</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideMode(null)}
                  aria-label="Close install guide"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li>1. Open this page in Safari on your iPhone or iPad.</li>
                <li>
                  2. Tap the <strong className="text-white">Share</strong> button in the toolbar.
                </li>
                <li>
                  3. Scroll down and select{' '}
                  <strong className="text-white">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setGuideMode(null)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Android browser fallback (e.g., Firefox Mobile, Samsung Internet, or dismissed native prompt)
  if (!compact && isAndroid) {
    return (
      <>
        <button
          type="button"
          onClick={() => setGuideMode('android')}
          aria-label="Install instructions for Android"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-[#F4F7FF] transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4 text-sky-400 shrink-0" />
          <span>Install App</span>
        </button>

        {guideMode === 'android' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#1D2030] p-6 text-[#F4F7FF] shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5 text-sky-400 shrink-0" />
                  <h3 className="text-base font-semibold sm:text-lg">Install on Android</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideMode(null)}
                  aria-label="Close install guide"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li>1. Open your browser menu (three dots at the top or bottom corner).</li>
                <li>
                  2. Tap <strong className="text-white">Install app</strong> or{' '}
                  <strong className="text-white">Add to Home screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setGuideMode(null)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-[#1D2030] px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400 shrink-0" />
      <span>Offline Mode · Progress saved locally</span>
    </div>
  );
};
