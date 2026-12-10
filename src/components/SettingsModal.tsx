import React, { useState } from 'react';
import {
  Accessibility,
  Music,
  Palette,
  RotateCcw,
  Shapes,
  Volume2,
  X,
} from 'lucide-react';
import { THEMES, ThemePalette } from '../engine/themes';
import { GameSettings, ThemeId } from '../engine/types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  settings: GameSettings;
  theme: ThemePalette;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  theme,
  onUpdateSettings,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 shadow-2xl"
        style={{ backgroundColor: theme.bgSecondary, color: theme.textPrimary }}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <h2 className="text-xl font-bold tracking-tight">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* Audio Controls */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-400">Audio</h3>

            <button
              type="button"
              onClick={() => onUpdateSettings({ sfxEnabled: !settings.sfxEnabled })}
              className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition hover:bg-white/[0.08]"
            >
              <div className="flex items-center gap-3">
                <Volume2 className="h-5 w-5 text-sky-400" />
                <div>
                  <div className="text-sm font-medium text-white">Sound Effects</div>
                  <div className="text-xs text-slate-400">Glass taps, liquid pours, chimes</div>
                </div>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  settings.sfxEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {settings.sfxEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
              className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition hover:bg-white/[0.08]"
            >
              <div className="flex items-center gap-3">
                <Music className="h-5 w-5 text-violet-400" />
                <div>
                  <div className="text-sm font-medium text-white">Ambient Music</div>
                  <div className="text-xs text-slate-400">Gentle procedural synth pads</div>
                </div>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  settings.musicEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {settings.musicEnabled ? 'On' : 'Off'}
              </span>
            </button>
          </div>

          {/* Theme Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Palette className="h-3.5 w-3.5" />
              <span>Studio Theme</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(THEMES) as ThemeId[]).map((id) => {
                const t = THEMES[id];
                const active = settings.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: id })}
                    className={`flex min-h-[52px] items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'border-violet-400 bg-violet-500/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-full border border-white/25"
                      style={{
                        background: `linear-gradient(135deg, ${t.accentPrimary}, ${t.accentSecondary})`,
                      }}
                    />
                    <span className="text-xs font-semibold">{t.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accessibility */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-400">Accessibility</h3>

            <button
              type="button"
              onClick={() => onUpdateSettings({ showSymbols: !settings.showSymbols })}
              className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition hover:bg-white/[0.08]"
            >
              <div className="flex items-center gap-3">
                <Shapes className="h-5 w-5 text-emerald-400" />
                <div>
                  <div className="text-sm font-medium text-white">Liquid Pattern Symbols</div>
                  <div className="text-xs text-slate-400">
                    Overlay distinct shapes on each liquid color
                  </div>
                </div>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  settings.showSymbols
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {settings.showSymbols ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ reducedMotion: !settings.reducedMotion })}
              className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition hover:bg-white/[0.08]"
            >
              <div className="flex items-center gap-3">
                <Accessibility className="h-5 w-5 text-amber-400" />
                <div>
                  <div className="text-sm font-medium text-white">Reduced Motion</div>
                  <div className="text-xs text-slate-400">
                    Simplify pouring transitions and particle effects
                  </div>
                </div>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  settings.reducedMotion
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {settings.reducedMotion ? 'On' : 'Off'}
              </span>
            </button>
          </div>

          {/* App Install & Data */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <PWAInstallButton />

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Saved Progress</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="min-h-[44px] rounded-xl bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-400"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] rounded-xl border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
