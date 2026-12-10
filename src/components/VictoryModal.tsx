import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, Grid3X3, RotateCcw, Star } from 'lucide-react';
import { ThemePalette } from '../engine/themes';

interface VictoryModalProps {
  levelNumber: number;
  isDaily: boolean;
  moves: number;
  parMoves: number;
  bestMoves: number | null;
  stars: number;
  isNewBest: boolean;
  reducedMotion: boolean;
  theme: ThemePalette;
  onNextLevel: () => void;
  onReplay: () => void;
  onOpenLevels: () => void;
  onBackHome: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  levelNumber,
  isDaily,
  moves,
  parMoves,
  bestMoves,
  stars,
  isNewBest,
  reducedMotion,
  theme,
  onNextLevel,
  onReplay,
  onOpenLevels,
  onBackHome,
}) => {
  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setTimeout(() => {
      confetti({
        particleCount: 75,
        spread: 70,
        origin: { y: 0.58 },
        colors: ['#A855F7', '#EF1A1A', '#0B5CF5', '#FFD400', '#20C922'],
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Level Complete"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div
        className="w-full max-w-md rounded-3xl border border-white/15 p-5 text-center shadow-2xl sm:p-8"
        style={{ backgroundColor: theme.bgSecondary, color: theme.textPrimary }}
      >
        <p className="text-xs font-semibold text-emerald-400">
          {isDaily ? 'Daily Challenge Complete' : `Level ${levelNumber} Complete`}
        </p>

        <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-white">
          {stars === 3 ? 'Flawless Pour' : stars === 2 ? 'Well Sorted' : 'Puzzle Solved'}
        </h2>

        {/* Stars */}
        <div className="mt-5 flex items-center justify-center gap-3">
          {[1, 2, 3].map((s) => {
            const earned = s <= stars;
            return (
              <div
                key={s}
                className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition-transform ${
                  earned
                    ? 'scale-105 border-amber-400/50 bg-amber-400/15'
                    : 'border-white/10 bg-white/5 opacity-45'
                }`}
              >
                <Star
                  className={`h-8 w-8 ${
                    earned ? 'fill-amber-400 text-amber-400' : 'text-slate-500'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Metrics */}
        <div
          className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 p-3 sm:gap-2.5 sm:p-3.5"
          style={{ backgroundColor: `${theme.bgPrimary}CC` }}
        >
          <div>
            <div className="text-[11px] text-slate-400">Moves</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
              {moves}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Target Par</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-sky-300 tabular-nums">
              {parMoves}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">
              {isNewBest ? 'New Best' : 'Personal Best'}
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-emerald-400 tabular-nums">
              {bestMoves ?? moves}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3">
          {isDaily ? (
            <button
              type="button"
              onClick={onBackHome}
              className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-semibold shadow-lg transition hover:brightness-110 ${
                theme.id === 'obsidian' || theme.id === 'ocean' ? 'text-slate-950' : 'text-white'
              }`}
              style={{
                background:
                  theme.id === 'obsidian'
                    ? 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)'
                    : theme.id === 'ocean'
                    ? 'linear-gradient(135deg, #45D6E8 0%, #2DD4BF 100%)'
                    : `linear-gradient(135deg, ${theme.accentPrimary} 0%, #6366F1 100%)`,
              }}
            >
              <span>Return Home</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onNextLevel}
              className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-semibold shadow-lg transition hover:brightness-110 ${
                theme.id === 'obsidian' || theme.id === 'ocean' ? 'text-slate-950' : 'text-white'
              }`}
              style={{
                background:
                  theme.id === 'obsidian'
                    ? 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)'
                    : theme.id === 'ocean'
                    ? 'linear-gradient(135deg, #45D6E8 0%, #2DD4BF 100%)'
                    : `linear-gradient(135deg, ${theme.accentPrimary} 0%, #6366F1 100%)`,
              }}
            >
              <span>Next Level ({levelNumber + 1})</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onOpenLevels}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              <Grid3X3 className="h-4 w-4" />
              <span>Levels</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
