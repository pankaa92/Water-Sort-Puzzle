import React, { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameView } from './components/GameView';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectModal } from './components/LevelSelectModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { StatsModal } from './components/StatsModal';
import { VictoryModal } from './components/VictoryModal';
import { evaluateAchievements } from './engine/achievements';
import {
  generateDailyChallenge,
  generateLevel,
  getDifficultyForLevel,
  getTodayDateKey,
} from './engine/levelGenerator';
import { THEMES } from './engine/themes';
import { ActiveSession, GameSettings, SaveData } from './engine/types';
import { calculateStars, cloneTubes } from './engine/validation';
import { clearSaveData, loadSaveData, persistSaveData } from './storage/saveManager';

type ModalType = 'none' | 'levels' | 'stats' | 'settings' | 'pause' | 'victory';

interface VictorySummary {
  levelNumber: number;
  isDaily: boolean;
  moves: number;
  parMoves: number;
  bestMoves: number;
  stars: number;
  isNewBest: boolean;
}

function getYesterdayKey(todayKey: string): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [view, setView] = useState<'home' | 'game'>(() =>
    saveData.activeSession && saveData.activeSession.moves > 0 ? 'game' : 'home'
  );
  const [modal, setModal] = useState<ModalType>('none');
  const [victorySummary, setVictorySummary] = useState<VictorySummary | null>(null);

  const theme = THEMES[saveData.settings.theme] ?? THEMES.obsidian;

  useEffect(() => {
    persistSaveData(saveData);
  }, [saveData]);

  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme.bgPrimary);
    }
    document.documentElement.style.backgroundColor = theme.bgPrimary;
    document.body.style.backgroundColor = theme.bgPrimary;
  }, [theme.bgPrimary]);

  useEffect(() => {
    soundEngine.setPreferences(
      saveData.settings.sfxEnabled,
      saveData.settings.musicEnabled
    );
  }, [saveData.settings.sfxEnabled, saveData.settings.musicEnabled]);

  const updateSettings = useCallback((partial: Partial<GameSettings>) => {
    soundEngine.unlockFromGesture();
    soundEngine.playClick();
    setSaveData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const startCampaignLevel = useCallback((levelNumber: number) => {
    soundEngine.unlockFromGesture();
    soundEngine.playClick();
    const config = generateLevel(levelNumber);

    const newSession: ActiveSession = {
      mode: 'campaign',
      levelNumber: config.levelNumber,
      tubes: cloneTubes(config.tubes),
      initialTubes: cloneTubes(config.tubes),
      history: [],
      moves: 0,
      parMoves: config.parMoves,
      extraTubeUsed: false,
      hintsUsed: 0,
      undoCount: 0,
    };

    setSaveData((prev) => ({
      ...prev,
      currentLevel: levelNumber,
      activeSession: newSession,
      stats: {
        ...prev.stats,
        gamesPlayed: prev.stats.gamesPlayed + 1,
      },
    }));
    setVictorySummary(null);
    setModal('none');
    setView('game');
  }, []);

  const startDailyChallenge = useCallback(() => {
    soundEngine.unlockFromGesture();
    soundEngine.playClick();
    const dateKey = getTodayDateKey();
    const config = generateDailyChallenge(dateKey);

    const newSession: ActiveSession = {
      mode: 'daily',
      levelNumber: 0,
      dateKey,
      tubes: cloneTubes(config.tubes),
      initialTubes: cloneTubes(config.tubes),
      history: [],
      moves: 0,
      parMoves: config.parMoves,
      extraTubeUsed: false,
      hintsUsed: 0,
      undoCount: 0,
    };

    setSaveData((prev) => ({
      ...prev,
      activeSession: newSession,
      stats: {
        ...prev.stats,
        gamesPlayed: prev.stats.gamesPlayed + 1,
      },
    }));
    setVictorySummary(null);
    setModal('none');
    setView('game');
  }, []);

  const continueSavedSession = useCallback(() => {
    soundEngine.unlockFromGesture();
    soundEngine.playClick();
    if (saveData.activeSession) {
      setVictorySummary(null);
      setModal('none');
      setView('game');
    } else {
      startCampaignLevel(saveData.highestUnlockedLevel);
    }
  }, [saveData.activeSession, saveData.highestUnlockedLevel, startCampaignLevel]);

  const handleSessionChange = useCallback((nextSession: ActiveSession) => {
    setSaveData((prev) => {
      const pourDelta = nextSession.moves > (prev.activeSession?.moves ?? 0) ? 1 : 0;
      const hintDelta =
        nextSession.hintsUsed > (prev.activeSession?.hintsUsed ?? 0) ? 1 : 0;
      const undoDelta =
        nextSession.undoCount > (prev.activeSession?.undoCount ?? 0) ? 1 : 0;

      return {
        ...prev,
        activeSession: nextSession,
        stats: {
          ...prev.stats,
          totalPours: prev.stats.totalPours + pourDelta,
          totalHintsUsed: prev.stats.totalHintsUsed + hintDelta,
          totalUndos: prev.stats.totalUndos + undoDelta,
        },
      };
    });
  }, []);

  const handleLevelComplete = useCallback((finalSession: ActiveSession) => {
    const stars = calculateStars(finalSession.moves, finalSession.parMoves);

    setSaveData((prev) => {
      const isDaily = finalSession.mode === 'daily';
      const lvl = finalSession.levelNumber;

      const completedLevels = { ...prev.completedLevels };
      let bestMoves = finalSession.moves;
      let isNewBest = false;

      if (!isDaily) {
        const existing = completedLevels[lvl];
        if (!existing) {
          isNewBest = true;
          completedLevels[lvl] = {
            bestMoves: finalSession.moves,
            stars,
            completedAt: Date.now(),
          };
        } else {
          if (finalSession.moves < existing.bestMoves) {
            isNewBest = true;
          }
          bestMoves = Math.min(existing.bestMoves, finalSession.moves);
          completedLevels[lvl] = {
            bestMoves,
            stars: Math.max(existing.stars, stars),
            completedAt: Date.now(),
          };
        }
      }

      const nextUnlocked = !isDaily
        ? Math.max(prev.highestUnlockedLevel, lvl + 1)
        : prev.highestUnlockedLevel;

      // Daily streak calculation
      let dailyCompletedDates = prev.stats.dailyCompletedDates;
      let currentDailyStreak = prev.stats.currentDailyStreak;
      let bestDailyStreak = prev.stats.bestDailyStreak;

      if (isDaily && finalSession.dateKey) {
        if (!dailyCompletedDates.includes(finalSession.dateKey)) {
          const yesterday = getYesterdayKey(finalSession.dateKey);
          currentDailyStreak = dailyCompletedDates.includes(yesterday)
            ? currentDailyStreak + 1
            : 1;
          bestDailyStreak = Math.max(bestDailyStreak, currentDailyStreak);
          dailyCompletedDates = [...dailyCompletedDates, finalSession.dateKey];
        }
      }

      const nextStats = {
        ...prev.stats,
        levelsWon: prev.stats.levelsWon + 1,
        perfectWins: prev.stats.perfectWins + (stars === 3 ? 1 : 0),
        noUndoWins: prev.stats.noUndoWins + (finalSession.undoCount === 0 ? 1 : 0),
        dailyCompletedDates,
        currentDailyStreak,
        bestDailyStreak,
      };

      const nextAchievements = evaluateAchievements(
        prev.achievements,
        completedLevels,
        nextStats
      );

      setVictorySummary({
        levelNumber: lvl,
        isDaily,
        moves: finalSession.moves,
        parMoves: finalSession.parMoves,
        bestMoves,
        stars,
        isNewBest,
      });

      return {
        ...prev,
        currentLevel: !isDaily ? lvl + 1 : prev.currentLevel,
        highestUnlockedLevel: nextUnlocked,
        completedLevels,
        achievements: nextAchievements,
        activeSession: null,
        stats: nextStats,
      };
    });

    setModal('victory');
  }, []);

  const handleRestartCurrent = useCallback(() => {
    setSaveData((prev) => {
      if (!prev.activeSession) return prev;
      return {
        ...prev,
        activeSession: {
          ...prev.activeSession,
          tubes: cloneTubes(prev.activeSession.initialTubes),
          history: [],
          moves: 0,
          extraTubeUsed: false,
          hintsUsed: 0,
          undoCount: 0,
        },
      };
    });
    setModal('none');
  }, []);

  const handleResetProgress = useCallback(() => {
    soundEngine.playClick();
    const fresh = clearSaveData();
    setSaveData(fresh);
    setVictorySummary(null);
    setModal('none');
    setView('home');
  }, []);

  const activeSession = saveData.activeSession;

  return (
    <div
      className="min-h-[100dvh] w-full font-sans antialiased"
      style={{ backgroundColor: theme.bgPrimary, color: theme.textPrimary }}
    >
      {view === 'home' || !activeSession ? (
        <HomeScreen
          saveData={saveData}
          theme={theme}
          onContinue={continueSavedSession}
          onPlayCurrent={() => startCampaignLevel(saveData.highestUnlockedLevel)}
          onOpenLevels={() => {
            soundEngine.unlockFromGesture();
            soundEngine.playClick();
            setModal('levels');
          }}
          onPlayDaily={startDailyChallenge}
          onOpenStats={() => {
            soundEngine.unlockFromGesture();
            soundEngine.playClick();
            setModal('stats');
          }}
          onOpenSettings={() => {
            soundEngine.unlockFromGesture();
            soundEngine.playClick();
            setModal('settings');
          }}
          onToggleSfx={() =>
            updateSettings({ sfxEnabled: !saveData.settings.sfxEnabled })
          }
          onToggleMusic={() =>
            updateSettings({ musicEnabled: !saveData.settings.musicEnabled })
          }
        />
      ) : (
        <GameView
          session={activeSession}
          difficulty={getDifficultyForLevel(activeSession.levelNumber)}
          theme={theme}
          sfxEnabled={saveData.settings.sfxEnabled}
          musicEnabled={saveData.settings.musicEnabled}
          showSymbols={saveData.settings.showSymbols}
          reducedMotion={saveData.settings.reducedMotion}
          isPaused={modal !== 'none'}
          onSessionChange={handleSessionChange}
          onLevelComplete={handleLevelComplete}
          onRestart={handleRestartCurrent}
          onPause={() => {
            soundEngine.unlockFromGesture();
            soundEngine.playClick();
            setModal('pause');
          }}
          onToggleSfx={() =>
            updateSettings({ sfxEnabled: !saveData.settings.sfxEnabled })
          }
          onToggleMusic={() =>
            updateSettings({ musicEnabled: !saveData.settings.musicEnabled })
          }
          onToggleSymbols={() =>
            updateSettings({ showSymbols: !saveData.settings.showSymbols })
          }
        />
      )}

      {modal === 'levels' && (
        <LevelSelectModal
          saveData={saveData}
          theme={theme}
          onSelectLevel={(lvl) => startCampaignLevel(lvl)}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'stats' && (
        <StatsModal saveData={saveData} theme={theme} onClose={() => setModal('none')} />
      )}

      {modal === 'settings' && (
        <SettingsModal
          settings={saveData.settings}
          theme={theme}
          onUpdateSettings={updateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => setModal(view === 'game' ? 'pause' : 'none')}
        />
      )}

      {modal === 'pause' && activeSession && (
        <PauseModal
          levelLabel={
            activeSession.mode === 'daily'
              ? `Daily Challenge · ${activeSession.dateKey ?? ''}`
              : `Level ${activeSession.levelNumber}`
          }
          theme={theme}
          onResume={() => setModal('none')}
          onRestart={handleRestartCurrent}
          onOpenSettings={() => setModal('settings')}
          onExitHome={() => {
            setModal('none');
            setView('home');
          }}
        />
      )}

      {modal === 'victory' && victorySummary && (
        <VictoryModal
          levelNumber={victorySummary.levelNumber}
          isDaily={victorySummary.isDaily}
          moves={victorySummary.moves}
          parMoves={victorySummary.parMoves}
          bestMoves={victorySummary.bestMoves}
          stars={victorySummary.stars}
          isNewBest={victorySummary.isNewBest}
          reducedMotion={saveData.settings.reducedMotion}
          theme={theme}
          onNextLevel={() => startCampaignLevel(victorySummary.levelNumber + 1)}
          onReplay={() =>
            victorySummary.isDaily
              ? startDailyChallenge()
              : startCampaignLevel(victorySummary.levelNumber)
          }
          onOpenLevels={() => setModal('levels')}
          onBackHome={() => {
            setModal('none');
            setView('home');
          }}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
