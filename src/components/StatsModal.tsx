import React from 'react';
import { Award, CheckCircle2, Flame, Star, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, getAchievementProgress } from '../engine/achievements';
import { ThemePalette } from '../engine/themes';
import { SaveData } from '../engine/types';

interface StatsModalProps {
  saveData: SaveData;
  theme: ThemePalette;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({ saveData, theme, onClose }) => {
  const completedCount = Object.keys(saveData.completedLevels).length;
  const totalStars = Object.values(saveData.completedLevels).reduce(
    (sum, r) => sum + r.stars,
    0
  );

  const statCards = [
    { label: 'Levels Solved', value: `${completedCount} / 500` },
    { label: 'Total Stars', value: `${totalStars}` },
    { label: 'Total Pours', value: `${saveData.stats.totalPours}` },
    { label: '3-Star Wins', value: `${saveData.stats.perfectWins}` },
    { label: 'Daily Challenges', value: `${saveData.stats.dailyCompletedDates.length}` },
    { label: 'Best Daily Streak', value: `${saveData.stats.bestDailyStreak}d` },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Statistics and Achievements"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 shadow-2xl"
        style={{ backgroundColor: theme.bgSecondary, color: theme.textPrimary }}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="text-xl font-bold tracking-tight">Statistics & Achievements</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statistics"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Summary Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {statCards.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 p-3.5 sm:p-4"
                style={{ backgroundColor: `${theme.bgPrimary}B8` }}
              >
                <div className="text-xs text-slate-400">{item.label}</div>
                <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* Daily Streak Highlight */}
          <div className="flex items-center justify-between rounded-2xl border border-sky-400/20 bg-sky-500/10 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <Flame className="h-5 w-5 text-amber-400" />
              <div>
                <div className="text-sm font-semibold text-white">Current Daily Streak</div>
                <div className="text-xs text-slate-300">
                  Play the Daily Challenge each day to build your streak.
                </div>
              </div>
            </div>
            <div className="font-mono text-xl font-bold text-sky-300 tabular-nums">
              {saveData.stats.currentDailyStreak} days
            </div>
          </div>

          {/* Achievements */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-200">
                Achievements ({saveData.achievements.length} / {ACHIEVEMENTS.length})
              </h3>
              <span className="flex items-center gap-1 text-xs text-amber-300">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span>{totalStars} Stars Earned</span>
              </span>
            </div>

            <div className="space-y-2.5">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = saveData.achievements.includes(ach.id);
                const progress = getAchievementProgress(
                  ach.id,
                  saveData.completedLevels,
                  saveData.stats
                );
                const pct = Math.min(100, Math.round((progress / ach.target) * 100));

                return (
                  <div
                    key={ach.id}
                    className={`rounded-2xl border p-3.5 transition ${
                      unlocked
                        ? 'border-emerald-400/35 bg-emerald-500/10'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            unlocked
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-white/5 text-slate-500'
                          }`}
                        >
                          {unlocked ? (
                            <CheckCircle2 className="h-5 w-5" />
                          ) : (
                            <Award className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-white">{ach.title}</div>
                          <div className="text-xs text-slate-400">{ach.description}</div>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
                        {progress} / {ach.target}
                      </span>
                    </div>

                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all ${
                          unlocked ? 'bg-emerald-400' : 'bg-violet-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
