import React from 'react';
import { Home, Play, RotateCcw, Settings } from 'lucide-react';
import { ThemePalette } from '../engine/themes';

interface PauseModalProps {
  levelLabel: string;
  theme: ThemePalette;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onExitHome: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  levelLabel,
  theme,
  onResume,
  onRestart,
  onOpenSettings,
  onExitHome,
}) => {
  const isLightCta = theme.id === 'obsidian' || theme.id === 'ocean';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-white/15 p-6 text-center shadow-2xl"
        style={{ backgroundColor: theme.bgSecondary, color: theme.textPrimary }}
      >
        <p className="text-xs font-medium text-slate-400">{levelLabel}</p>
        <h2 className="mt-1 text-2xl font-bold text-white">Game Paused</h2>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className={`flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition hover:brightness-110 ${
              isLightCta ? 'text-slate-950' : 'text-white'
            }`}
            style={{ backgroundColor: theme.accentPrimary }}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart Level</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
          >
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onExitHome}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-transparent px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5"
          >
            <Home className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};
