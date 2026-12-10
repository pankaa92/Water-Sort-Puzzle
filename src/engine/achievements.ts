import { AchievementDef, AchievementId, GameStats, LevelRecord } from './types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_win',
    title: 'First Drop',
    description: 'Complete your first Water Sort puzzle.',
    target: 1,
  },
  {
    id: 'perfect_3star',
    title: 'Precision Chemist',
    description: 'Earn 3 stars on 10 different levels.',
    target: 10,
  },
  {
    id: 'no_undo_win',
    title: 'Pure Intuition',
    description: 'Win 5 levels without using Undo.',
    target: 5,
  },
  {
    id: 'stars_25',
    title: 'Starlight Collector',
    description: 'Collect 25 stars across campaign levels.',
    target: 25,
  },
  {
    id: 'stars_100',
    title: 'Prism Master',
    description: 'Collect 100 stars across campaign levels.',
    target: 100,
  },
  {
    id: 'beginner_master',
    title: 'Apprentice Graduate',
    description: 'Complete all 20 Beginner levels.',
    target: 20,
  },
  {
    id: 'intermediate_master',
    title: 'Alchemist Adepts',
    description: 'Complete 50 campaign levels.',
    target: 50,
  },
  {
    id: 'daily_champion',
    title: 'Daily Ritual',
    description: 'Complete 3 Daily Challenges.',
    target: 3,
  },
  {
    id: 'streak_5',
    title: 'Steady Flow',
    description: 'Reach a 5-day Daily Challenge streak.',
    target: 5,
  },
  {
    id: 'collector_50',
    title: 'Liquid Maestro',
    description: 'Complete 100 total puzzles.',
    target: 100,
  },
];

export function evaluateAchievements(
  existing: AchievementId[],
  completedLevels: Record<number, LevelRecord>,
  stats: GameStats
): AchievementId[] {
  const unlocked = new Set<AchievementId>(existing);
  const completedEntries = Object.entries(completedLevels);
  const totalStars = completedEntries.reduce((acc, [, rec]) => acc + rec.stars, 0);
  const beginnerCount = completedEntries.filter(([lvl]) => Number(lvl) <= 20).length;

  if (stats.levelsWon >= 1) unlocked.add('first_win');
  if (stats.perfectWins >= 10) unlocked.add('perfect_3star');
  if (stats.noUndoWins >= 5) unlocked.add('no_undo_win');
  if (totalStars >= 25) unlocked.add('stars_25');
  if (totalStars >= 100) unlocked.add('stars_100');
  if (beginnerCount >= 20) unlocked.add('beginner_master');
  if (completedEntries.length >= 50) unlocked.add('intermediate_master');
  if (stats.dailyCompletedDates.length >= 3) unlocked.add('daily_champion');
  if (stats.bestDailyStreak >= 5) unlocked.add('streak_5');
  if (stats.levelsWon >= 100) unlocked.add('collector_50');

  return Array.from(unlocked);
}

export function getAchievementProgress(
  id: AchievementId,
  completedLevels: Record<number, LevelRecord>,
  stats: GameStats
): number {
  const completedEntries = Object.entries(completedLevels);
  const totalStars = completedEntries.reduce((acc, [, rec]) => acc + rec.stars, 0);
  const beginnerCount = completedEntries.filter(([lvl]) => Number(lvl) <= 20).length;

  switch (id) {
    case 'first_win':
      return Math.min(1, stats.levelsWon);
    case 'perfect_3star':
      return Math.min(10, stats.perfectWins);
    case 'no_undo_win':
      return Math.min(5, stats.noUndoWins);
    case 'stars_25':
      return Math.min(25, totalStars);
    case 'stars_100':
      return Math.min(100, totalStars);
    case 'beginner_master':
      return Math.min(20, beginnerCount);
    case 'intermediate_master':
      return Math.min(50, completedEntries.length);
    case 'daily_champion':
      return Math.min(3, stats.dailyCompletedDates.length);
    case 'streak_5':
      return Math.min(5, stats.bestDailyStreak);
    case 'collector_50':
      return Math.min(100, stats.levelsWon);
  }
}
