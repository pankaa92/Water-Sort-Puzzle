import React from 'react';
import {
  BarChart3,
  Calendar,
  Grid3X3,
  Music,
  Play,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getTodayDateKey } from '../engine/levelGenerator';
import { ThemePalette } from '../engine/themes';
import { SaveData } from '../engine/types';
import { HomeShowcase3D } from '../scene/HomeShowcase3D';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeScreenProps {
  saveData: SaveData;
  theme: ThemePalette;
  onContinue: () => void;
  onPlayCurrent: () => void;
  onOpenLevels: () => void;
  onPlayDaily: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  saveData,
  theme,
  onContinue,
  onPlayCurrent,
  onOpenLevels,
  onPlayDaily,
  onOpenStats,
  onOpenSettings,
  onToggleSfx,
  onToggleMusic,
}) => {
  const totalStars = Object.values(saveData.completedLevels).reduce(
    (sum, rec) => sum + rec.stars,
    0
  );
  const completedCount = Object.keys(saveData.completedLevels).length;
  const todayKey = getTodayDateKey();
  const dailyDoneToday = saveData.stats.dailyCompletedDates.includes(todayKey);
  const hasSavedSession = saveData.activeSession !== null && saveData.activeSession.moves > 0;
  const isLightPrimaryCta = theme.id === 'obsidian' || theme.id === 'ocean';

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden pt-[env(safe-area-inset-top)] pb-[max(1rem,env(safe-area-inset-bottom))]"
      style={{
        color: theme.textPrimary,
        background: `radial-gradient(circle at 50% 18%, ${theme.bgSecondary} 0%, ${theme.bgPrimary} 72%)`,
      }}
    >
      {/* Top Bar (Clean responsive 3-zone header) */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3.5 py-3 sm:gap-4 sm:px-8 sm:py-5">
        <span className="truncate text-sm font-semibold tracking-tight text-slate-100 sm:text-lg">
          Water Sort Puzzle
        </span>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <PWAInstallButton compact />

          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={saveData.settings.sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={saveData.settings.sfxEnabled ? 'Sound Effects On' : 'Sound Effects Off'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:h-11 sm:w-11"
          >
            {saveData.settings.sfxEnabled ? (
              <Volume2 className="h-4 w-4 text-sky-400 sm:h-5 sm:w-5" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400 sm:h-5 sm:w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={saveData.settings.musicEnabled ? 'Turn music off' : 'Turn music on'}
            title={saveData.settings.musicEnabled ? 'Ambient Music On' : 'Ambient Music Off'}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:h-11 sm:w-11 ${
              saveData.settings.musicEnabled
                ? 'border-violet-400/40 bg-violet-500/20 text-violet-200'
                : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            <Music className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:h-11 sm:w-11"
          >
            <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-4 px-4 pb-4 pt-1 sm:gap-6 sm:px-6 sm:pb-8 sm:pt-2 lg:grid lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left / Top: Title & Controls */}
        <div className="flex w-full flex-col items-center text-center lg:col-span-5 lg:items-start lg:text-left">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-300 sm:gap-2.5 sm:text-sm lg:justify-start">
            <span className="font-mono tabular-nums" style={{ color: theme.accentSecondary }}>
              Level {saveData.highestUnlockedLevel} Unlocked
            </span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span className="font-mono tabular-nums">{totalStars} Stars</span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span className="font-mono tabular-nums">{completedCount} / 500 Solved</span>
          </div>

          <h1 className="mt-2.5 text-balance text-3xl font-bold tracking-tight text-white sm:mt-3 sm:text-5xl lg:text-6xl">
            Water Sort Puzzle
          </h1>

          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-300 sm:mt-4 sm:text-base">
            Pour luminous liquids between transparent 3D glass vessels until every tube holds a
            single pure color.
          </p>

          {/* Primary Actions */}
          <div className="mt-5 flex w-full max-w-sm flex-col gap-2.5 sm:mt-7 sm:gap-3">
            {hasSavedSession && saveData.activeSession && (
              <button
                type="button"
                onClick={onContinue}
                className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:min-h-[54px] sm:gap-3 sm:px-6 sm:py-3.5 sm:text-base"
                style={{
                  background: `linear-gradient(135deg, ${theme.accentSecondary} 0%, #6EE7B7 100%)`,
                  boxShadow: `0 12px 30px -8px ${theme.accentSecondary}65`,
                }}
              >
                <RotateCcw className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                <span className="truncate">
                  Continue{' '}
                  {saveData.activeSession.mode === 'daily'
                    ? 'Daily Challenge'
                    : `Level ${saveData.activeSession.levelNumber}`}
                </span>
                <span className="font-mono text-xs font-medium opacity-80 tabular-nums shrink-0">
                  ({saveData.activeSession.moves}m)
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onPlayCurrent}
              className={`flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-semibold shadow-lg transition hover:brightness-110 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:min-h-[54px] sm:px-6 sm:py-3.5 sm:text-base ${
                isLightPrimaryCta ? 'text-slate-950' : 'text-white'
              }`}
              style={{
                background:
                  theme.id === 'obsidian'
                    ? 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)'
                    : theme.id === 'ocean'
                    ? 'linear-gradient(135deg, #45D6E8 0%, #2DD4BF 100%)'
                    : `linear-gradient(135deg, ${theme.accentPrimary} 0%, #6366F1 100%)`,
                boxShadow: `0 12px 30px -8px ${theme.accentPrimary}65`,
              }}
            >
              <Play className="h-4 w-4 fill-current shrink-0 sm:h-5 sm:w-5" />
              <span>Play Level {saveData.highestUnlockedLevel}</span>
            </button>

            <div className="mt-0.5 grid grid-cols-3 gap-2 sm:mt-1 sm:gap-2.5">
              <button
                type="button"
                onClick={onOpenLevels}
                className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-white/15 px-1.5 py-2 text-[11px] font-medium text-[#F4F7FF] transition hover:border-white/30 hover:brightness-115 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[52px] sm:px-3 sm:py-2.5 sm:text-xs"
                style={{ backgroundColor: `${theme.bgSecondary}D9` }}
              >
                <Grid3X3 className="h-4 w-4 shrink-0" style={{ color: theme.accentPrimary }} />
                <span className="whitespace-nowrap">Levels</span>
              </button>

              <button
                type="button"
                onClick={onPlayDaily}
                className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-white/15 px-1.5 py-2 text-[11px] font-medium text-[#F4F7FF] transition hover:border-white/30 hover:brightness-115 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[52px] sm:px-3 sm:py-2.5 sm:text-xs"
                style={{ backgroundColor: `${theme.bgSecondary}D9` }}
              >
                <Calendar
                  className="h-4 w-4 shrink-0"
                  style={{ color: dailyDoneToday ? '#34D399' : theme.accentSecondary }}
                />
                <span className="whitespace-nowrap">
                  {dailyDoneToday ? 'Daily Done' : 'Daily'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenStats}
                className="flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border border-white/15 px-1.5 py-2 text-[11px] font-medium text-[#F4F7FF] transition hover:border-white/30 hover:brightness-115 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[52px] sm:px-3 sm:py-2.5 sm:text-xs"
                style={{ backgroundColor: `${theme.bgSecondary}D9` }}
              >
                <BarChart3 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span className="whitespace-nowrap">Statistics</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right / Bottom: Live 3D Glass Tube Showcase */}
        <div
          className="relative h-[clamp(210px,33dvh,360px)] w-full overflow-hidden rounded-3xl border border-white/15 shadow-2xl lg:col-span-7 lg:h-[500px]"
          style={{ backgroundColor: `${theme.sceneBg}CC` }}
        >
          <HomeShowcase3D
            theme={theme}
            reducedMotion={saveData.settings.reducedMotion}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 px-4 py-3 text-[11px] text-slate-200 sm:px-5 sm:py-3.5 sm:text-xs">
            <span className="truncate">{theme.name} · Glass Edition</span>
            <span className="font-mono tabular-nums text-slate-300 shrink-0">
              {saveData.achievements.length} / 10 Achievements
            </span>
          </div>
        </div>
      </main>
    </div>
  );
};
