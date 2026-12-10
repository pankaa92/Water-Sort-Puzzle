import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Star, X } from 'lucide-react';
import { getDifficultyForLevel } from '../engine/levelGenerator';
import { ThemePalette } from '../engine/themes';
import { SaveData } from '../engine/types';

interface LevelSelectModalProps {
  saveData: SaveData;
  theme: ThemePalette;
  onSelectLevel: (levelNumber: number) => void;
  onClose: () => void;
}

type CategoryTab = 'beginner' | 'intermediate' | 'advanced' | 'expert' | 'endless';

const CATEGORIES: {
  id: CategoryTab;
  label: string;
  rangeLabel: string;
  start: number;
  end: number;
}[] = [
  { id: 'beginner', label: 'Beginner', rangeLabel: '1–20', start: 1, end: 20 },
  { id: 'intermediate', label: 'Intermediate', rangeLabel: '21–100', start: 21, end: 100 },
  { id: 'advanced', label: 'Advanced', rangeLabel: '101–300', start: 101, end: 300 },
  { id: 'expert', label: 'Expert', rangeLabel: '301–500', start: 301, end: 500 },
  { id: 'endless', label: 'Endless', rangeLabel: '501+', start: 501, end: 600 },
];

const PAGE_SIZE = 25;

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  saveData,
  theme,
  onSelectLevel,
  onClose,
}) => {
  const initialCategory = useMemo<CategoryTab>(() => {
    const lvl = saveData.highestUnlockedLevel;
    if (lvl <= 20) return 'beginner';
    if (lvl <= 100) return 'intermediate';
    if (lvl <= 300) return 'advanced';
    if (lvl <= 500) return 'expert';
    return 'endless';
  }, [saveData.highestUnlockedLevel]);

  const [activeTab, setActiveTab] = useState<CategoryTab>(initialCategory);
  const [page, setPage] = useState(0);

  const currentCat = CATEGORIES.find((c) => c.id === activeTab)!;

  // Dynamic end for endless mode so players can keep progressing past 600+
  const effectiveEnd =
    activeTab === 'endless'
      ? Math.max(600, Math.ceil((saveData.highestUnlockedLevel + 50) / 25) * 25)
      : currentCat.end;

  const totalLevelsInCat = effectiveEnd - currentCat.start + 1;
  const totalPages = Math.ceil(totalLevelsInCat / PAGE_SIZE);
  const safePage = Math.min(page, Math.max(0, totalPages - 1));

  const pageStart = currentCat.start + safePage * PAGE_SIZE;
  const pageEnd = Math.min(effectiveEnd, pageStart + PAGE_SIZE - 1);

  const levels = useMemo(() => {
    const list: number[] = [];
    for (let i = pageStart; i <= pageEnd; i++) {
      list.push(i);
    }
    return list;
  }, [pageStart, pageEnd]);

  const handleTabChange = (tab: CategoryTab) => {
    setActiveTab(tab);
    setPage(0);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Level"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 shadow-2xl"
        style={{ backgroundColor: theme.bgSecondary, color: theme.textPrimary }}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Select Level</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Unlocked up to Level {saveData.highestUnlockedLevel} ·{' '}
              {Object.keys(saveData.completedLevels).length} completed
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selector"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-4 py-2.5 sm:px-6"
          style={{ backgroundColor: `${theme.bgPrimary}B8` }}
        >
          {CATEGORIES.map((cat) => {
            const active = cat.id === activeTab;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleTabChange(cat.id)}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  active
                    ? 'bg-violet-500 text-white shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {cat.label} ({cat.rangeLabel})
              </button>
            );
          })}
        </div>

        {/* Level Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {levels.map((lvl) => {
              const unlocked = lvl <= saveData.highestUnlockedLevel;
              const record = saveData.completedLevels[lvl];
              const isCurrent = lvl === saveData.highestUnlockedLevel;
              const tier = getDifficultyForLevel(lvl);

              return (
                <button
                  key={lvl}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectLevel(lvl)}
                  aria-label={
                    unlocked
                      ? `Play Level ${lvl}, ${tier}${record ? `, ${record.stars} stars, best ${record.bestMoves} moves` : ''}`
                      : `Level ${lvl} locked`
                  }
                  className={`flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-2.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    !unlocked
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-500'
                      : isCurrent
                      ? 'border-sky-400/60 bg-sky-500/15 text-white hover:bg-sky-500/25'
                      : record
                      ? 'border-emerald-400/30 bg-emerald-500/10 text-white hover:bg-emerald-500/20'
                      : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                  }`}
                >
                  {unlocked ? (
                    <>
                      <span className="font-mono text-base font-bold tabular-nums">{lvl}</span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              record && s <= record.stars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      {record && (
                        <span className="font-mono text-[10px] text-slate-300 tabular-nums">
                          {record.bestMoves}m
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4 text-slate-500" />
                      <span className="font-mono text-xs tabular-nums">{lvl}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div
            className="flex items-center justify-between gap-2 border-t border-white/10 px-3.5 py-3 sm:px-6"
            style={{ backgroundColor: `${theme.bgPrimary}B8` }}
          >
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 disabled:opacity-40 hover:bg-white/10 sm:gap-1.5 sm:px-3.5 sm:text-xs"
            >
              <ChevronLeft className="h-4 w-4 shrink-0" />
              <span>Prev</span>
            </button>

            <span className="font-mono text-[11px] text-slate-300 tabular-nums sm:text-xs">
              Levels {pageStart}–{pageEnd}
            </span>

            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 disabled:opacity-40 hover:bg-white/10 sm:gap-1.5 sm:px-3.5 sm:text-xs"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
