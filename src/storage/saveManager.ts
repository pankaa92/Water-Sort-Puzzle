import { evaluateAchievements } from '../engine/achievements';
import {
  ActiveSession,
  GameSettings,
  GameStats,
  LevelRecord,
  SaveData,
  ThemeId,
} from '../engine/types';

const STORAGE_KEY = 'water_sort_3d_save_v1';

const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  musicEnabled: false,
  theme: 'obsidian',
  showSymbols: false,
  reducedMotion:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
};

const DEFAULT_STATS: GameStats = {
  gamesPlayed: 0,
  levelsWon: 0,
  totalPours: 0,
  totalHintsUsed: 0,
  totalUndos: 0,
  dailyCompletedDates: [],
  currentDailyStreak: 0,
  bestDailyStreak: 0,
  perfectWins: 0,
  noUndoWins: 0,
};

export function createDefaultSaveData(): SaveData {
  return {
    version: 1,
    currentLevel: 1,
    highestUnlockedLevel: 1,
    completedLevels: {},
    achievements: [],
    activeSession: null,
    settings: { ...DEFAULT_SETTINGS },
    stats: { ...DEFAULT_STATS },
  };
}

function isValidTubeArray(val: unknown): val is number[][] {
  if (!Array.isArray(val)) return false;
  return val.every(
    (tube) =>
      Array.isArray(tube) &&
      tube.length <= 4 &&
      tube.every((unit) => typeof unit === 'number' && Number.isInteger(unit) && unit >= 0)
  );
}

function sanitizeTheme(val: unknown): ThemeId {
  if (val === 'midnight' || val === 'aurora' || val === 'ocean' || val === 'obsidian') {
    return val;
  }
  return 'obsidian';
}

export function loadSaveData(): SaveData {
  const fallback = createDefaultSaveData();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const completedLevels: Record<number, LevelRecord> = {};
    if (parsed.completedLevels && typeof parsed.completedLevels === 'object') {
      for (const [k, v] of Object.entries(parsed.completedLevels)) {
        const lvl = Number(k);
        if (
          Number.isInteger(lvl) &&
          lvl >= 1 &&
          v &&
          typeof v === 'object' &&
          typeof v.bestMoves === 'number' &&
          typeof v.stars === 'number'
        ) {
          completedLevels[lvl] = {
            bestMoves: Math.max(1, v.bestMoves),
            stars: Math.min(3, Math.max(1, v.stars)),
            completedAt: typeof v.completedAt === 'number' ? v.completedAt : Date.now(),
          };
        }
      }
    }

    let activeSession: ActiveSession | null = null;
    if (
      parsed.activeSession &&
      typeof parsed.activeSession === 'object' &&
      isValidTubeArray(parsed.activeSession.tubes) &&
      isValidTubeArray(parsed.activeSession.initialTubes)
    ) {
      activeSession = {
        mode: parsed.activeSession.mode === 'daily' ? 'daily' : 'campaign',
        levelNumber:
          typeof parsed.activeSession.levelNumber === 'number'
            ? parsed.activeSession.levelNumber
            : 1,
        dateKey:
          typeof parsed.activeSession.dateKey === 'string'
            ? parsed.activeSession.dateKey
            : undefined,
        tubes: parsed.activeSession.tubes,
        initialTubes: parsed.activeSession.initialTubes,
        history: Array.isArray(parsed.activeSession.history)
          ? parsed.activeSession.history.filter(
              (h) => h && isValidTubeArray(h.tubes) && typeof h.moves === 'number'
            )
          : [],
        moves: typeof parsed.activeSession.moves === 'number' ? parsed.activeSession.moves : 0,
        parMoves:
          typeof parsed.activeSession.parMoves === 'number' ? parsed.activeSession.parMoves : 10,
        extraTubeUsed: Boolean(parsed.activeSession.extraTubeUsed),
        hintsUsed:
          typeof parsed.activeSession.hintsUsed === 'number' ? parsed.activeSession.hintsUsed : 0,
        undoCount:
          typeof parsed.activeSession.undoCount === 'number' ? parsed.activeSession.undoCount : 0,
      };
    }

    const settings: GameSettings = {
      sfxEnabled:
        typeof parsed.settings?.sfxEnabled === 'boolean'
          ? parsed.settings.sfxEnabled
          : DEFAULT_SETTINGS.sfxEnabled,
      musicEnabled:
        typeof parsed.settings?.musicEnabled === 'boolean'
          ? parsed.settings.musicEnabled
          : DEFAULT_SETTINGS.musicEnabled,
      theme: sanitizeTheme(parsed.settings?.theme),
      showSymbols:
        typeof parsed.settings?.showSymbols === 'boolean'
          ? parsed.settings.showSymbols
          : DEFAULT_SETTINGS.showSymbols,
      reducedMotion:
        typeof parsed.settings?.reducedMotion === 'boolean'
          ? parsed.settings.reducedMotion
          : DEFAULT_SETTINGS.reducedMotion,
    };

    const stats: GameStats = {
      gamesPlayed:
        typeof parsed.stats?.gamesPlayed === 'number' ? parsed.stats.gamesPlayed : 0,
      levelsWon: typeof parsed.stats?.levelsWon === 'number' ? parsed.stats.levelsWon : 0,
      totalPours: typeof parsed.stats?.totalPours === 'number' ? parsed.stats.totalPours : 0,
      totalHintsUsed:
        typeof parsed.stats?.totalHintsUsed === 'number' ? parsed.stats.totalHintsUsed : 0,
      totalUndos: typeof parsed.stats?.totalUndos === 'number' ? parsed.stats.totalUndos : 0,
      dailyCompletedDates: Array.isArray(parsed.stats?.dailyCompletedDates)
        ? parsed.stats.dailyCompletedDates.filter((d): d is string => typeof d === 'string')
        : [],
      currentDailyStreak:
        typeof parsed.stats?.currentDailyStreak === 'number'
          ? parsed.stats.currentDailyStreak
          : 0,
      bestDailyStreak:
        typeof parsed.stats?.bestDailyStreak === 'number' ? parsed.stats.bestDailyStreak : 0,
      perfectWins: typeof parsed.stats?.perfectWins === 'number' ? parsed.stats.perfectWins : 0,
      noUndoWins: typeof parsed.stats?.noUndoWins === 'number' ? parsed.stats.noUndoWins : 0,
    };

    const highestUnlockedLevel =
      typeof parsed.highestUnlockedLevel === 'number' && parsed.highestUnlockedLevel >= 1
        ? parsed.highestUnlockedLevel
        : 1;

    const currentLevel =
      typeof parsed.currentLevel === 'number' && parsed.currentLevel >= 1
        ? parsed.currentLevel
        : highestUnlockedLevel;

    const achievements = evaluateAchievements(
      Array.isArray(parsed.achievements) ? parsed.achievements : [],
      completedLevels,
      stats
    );

    return {
      version: 1,
      currentLevel,
      highestUnlockedLevel,
      completedLevels,
      achievements,
      activeSession,
      settings,
      stats,
    };
  } catch {
    return fallback;
  }
}

export function persistSaveData(data: SaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearSaveData(): SaveData {
  const fresh = createDefaultSaveData();
  persistSaveData(fresh);
  return fresh;
}
