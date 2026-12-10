export const TUBE_CAPACITY = 4;

export type ColorId = number;

export type Tube = ColorId[];

export interface Move {
  from: number;
  to: number;
  amount: number;
  color: ColorId;
}

export type DifficultyTier = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export interface LevelConfig {
  levelNumber: number;
  difficulty: DifficultyTier;
  colorCount: number;
  emptyTubeCount: number;
  tubes: Tube[];
  parMoves: number;
  isDaily?: boolean;
  dateKey?: string;
}

export type ThemeId = 'midnight' | 'aurora' | 'ocean' | 'obsidian';

export interface LevelRecord {
  bestMoves: number;
  stars: number;
  completedAt: number;
}

export type AchievementId =
  | 'first_win'
  | 'streak_5'
  | 'stars_25'
  | 'stars_100'
  | 'beginner_master'
  | 'intermediate_master'
  | 'daily_champion'
  | 'no_undo_win'
  | 'perfect_3star'
  | 'collector_50';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  target: number;
}

export interface HistoryEntry {
  tubes: Tube[];
  moves: number;
}

export interface ActiveSession {
  mode: 'campaign' | 'daily';
  levelNumber: number;
  dateKey?: string;
  tubes: Tube[];
  initialTubes: Tube[];
  history: HistoryEntry[];
  moves: number;
  parMoves: number;
  extraTubeUsed: boolean;
  hintsUsed: number;
  undoCount: number;
}

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  theme: ThemeId;
  showSymbols: boolean;
  reducedMotion: boolean;
}

export interface GameStats {
  gamesPlayed: number;
  levelsWon: number;
  totalPours: number;
  totalHintsUsed: number;
  totalUndos: number;
  dailyCompletedDates: string[];
  currentDailyStreak: number;
  bestDailyStreak: number;
  perfectWins: number;
  noUndoWins: number;
}

export interface SaveData {
  version: number;
  currentLevel: number;
  highestUnlockedLevel: number;
  completedLevels: Record<number, LevelRecord>;
  achievements: AchievementId[];
  activeSession: ActiveSession | null;
  settings: GameSettings;
  stats: GameStats;
}
