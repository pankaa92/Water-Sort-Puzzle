import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Lightbulb,
  Music,
  Pause,
  Plus,
  RotateCcw,
  Shapes,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getLiquidColor } from '../engine/colors';
import { getBestHint } from '../engine/solver';
import { ThemePalette } from '../engine/themes';
import { ActiveSession, DifficultyTier, Move, TUBE_CAPACITY } from '../engine/types';
import {
  cloneTubes,
  executePour,
  hasAnyProductiveMove,
  isGameWon,
  isTubeComplete,
  validatePour,
} from '../engine/validation';
import { PourAnimationRequest, WaterSortScene } from '../scene/WaterSortScene';

interface GameViewProps {
  session: ActiveSession;
  difficulty: DifficultyTier;
  theme: ThemePalette;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  showSymbols: boolean;
  reducedMotion: boolean;
  isPaused: boolean;
  onSessionChange: (nextSession: ActiveSession) => void;
  onLevelComplete: (finalSession: ActiveSession) => void;
  onRestart: () => void;
  onPause: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onToggleSymbols: () => void;
}

const REJECTION_MESSAGES: Record<string, string> = {
  source_empty: 'Select a tube with liquid first.',
  source_complete: 'Completed tubes are sealed.',
  dest_full: 'Destination tube is already full.',
  color_mismatch: 'Top liquid colors must match to pour.',
};

export const GameView: React.FC<GameViewProps> = ({
  session,
  difficulty,
  theme,
  sfxEnabled,
  musicEnabled,
  showSymbols,
  reducedMotion,
  isPaused,
  onSessionChange,
  onLevelComplete,
  onRestart,
  onPause,
  onToggleSfx,
  onToggleMusic,
  onToggleSymbols,
}) => {
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const [hintMove, setHintMove] = useState<Move | null>(null);
  const [invalidShake, setInvalidShake] = useState<{ tubeIndex: number; token: number } | null>(
    null
  );
  const [pendingPour, setPendingPour] = useState<PourAnimationRequest | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const pourCounterRef = useRef(1);
  const shakeCounterRef = useRef(1);
  const feedbackTimerRef = useRef<number | null>(null);

  const isAnimating = pendingPour !== null;
  const won = isGameWon(session.tubes);
  const deadEnd = !won && !isAnimating && !hasAnyProductiveMove(session.tubes);

  const triggerInvalidShake = useCallback((tubeIndex: number) => {
    setInvalidShake({ tubeIndex, token: shakeCounterRef.current++ });
  }, []);

  const showToast = useCallback((msg: string, duration = 2600) => {
    setFeedbackMsg(msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackMsg(null);
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  // Clear selection/hints when level resets
  useEffect(() => {
    setSelectedTube(null);
    setHintMove(null);
    setInvalidShake(null);
    setPendingPour(null);
  }, [session.levelNumber, session.mode, session.dateKey]);

  const handleSelectTube = useCallback(
    (idx: number) => {
      soundEngine.unlockFromGesture();
      if (isAnimating || isPaused || won) return;

      const clickedTube = session.tubes[idx];
      if (!clickedTube) return;

      // Deselect if tapping the already selected tube
      if (selectedTube === idx) {
        soundEngine.playClick();
        setSelectedTube(null);
        return;
      }

      // First tap: pick source tube
      if (selectedTube === null) {
        if (clickedTube.length === 0) {
          soundEngine.playInvalid();
          triggerInvalidShake(idx);
          showToast('Empty tube cannot be poured from.');
          return;
        }
        if (isTubeComplete(clickedTube)) {
          soundEngine.playInvalid();
          triggerInvalidShake(idx);
          showToast('Completed tubes are sealed.');
          return;
        }
        soundEngine.playSelect();
        setSelectedTube(idx);
        return;
      }

      // Second tap: validate pour from selectedTube -> idx
      const check = validatePour(session.tubes, selectedTube, idx);
      if (!check.valid) {
        soundEngine.playInvalid();
        triggerInvalidShake(idx);
        showToast(REJECTION_MESSAGES[check.reason] ?? 'Invalid move.');
        if (
          check.reason === 'color_mismatch' &&
          clickedTube.length > 0 &&
          !isTubeComplete(clickedTube)
        ) {
          setSelectedTube(idx);
        } else {
          setSelectedTube(null);
        }
        return;
      }

      // Valid pour! Lock input and trigger GSAP 3D animation before committing state
      setHintMove(null);
      const fromIdx = selectedTube;
      setSelectedTube(null);
      soundEngine.playPour(check.amount);

      setPendingPour({
        id: pourCounterRef.current++,
        from: fromIdx,
        to: idx,
        amount: check.amount,
        color: check.color,
      });
    },
    [isAnimating, isPaused, won, session.tubes, selectedTube, showToast, triggerInvalidShake]
  );

  const handlePourAnimationComplete = useCallback(
    (req: PourAnimationRequest) => {
      setPendingPour(null);
      const result = executePour(session.tubes, req.from, req.to);
      if (!result) return;

      const completedDest = isTubeComplete(result.tubes[req.to]);
      if (completedDest) {
        soundEngine.playTubeComplete();
      }

      const nextSession: ActiveSession = {
        ...session,
        tubes: result.tubes,
        history: [
          ...session.history,
          { tubes: cloneTubes(session.tubes), moves: session.moves },
        ],
        moves: session.moves + 1,
      };

      onSessionChange(nextSession);

      if (isGameWon(result.tubes)) {
        soundEngine.playWin();
        onLevelComplete(nextSession);
      }
    },
    [session, onSessionChange, onLevelComplete]
  );

  const handleUndo = useCallback(() => {
    soundEngine.unlockFromGesture();
    if (isAnimating || isPaused || won || session.history.length === 0) return;

    const prev = session.history[session.history.length - 1];
    soundEngine.playUndo();
    setSelectedTube(null);
    setHintMove(null);

    onSessionChange({
      ...session,
      tubes: cloneTubes(prev.tubes),
      history: session.history.slice(0, -1),
      moves: prev.moves,
      undoCount: session.undoCount + 1,
    });
  }, [isAnimating, isPaused, won, session, onSessionChange]);

  const handleHint = useCallback(() => {
    soundEngine.unlockFromGesture();
    if (isAnimating || isPaused || won) return;

    soundEngine.playClick();
    const move = getBestHint(session.tubes);
    if (!move) {
      soundEngine.playInvalid();
      showToast('No winning path from here. Try Undo or +Tube!', 3400);
      setHintMove(null);
      return;
    }

    setSelectedTube(null);
    setHintMove(move);
    onSessionChange({
      ...session,
      hintsUsed: session.hintsUsed + 1,
    });
    const colorName = getLiquidColor(move.color).name;
    showToast(`Hint: Pour ${colorName} from Tube ${move.from + 1} to Tube ${move.to + 1}`, 3500);
  }, [isAnimating, isPaused, won, session, onSessionChange, showToast]);

  const handleExtraTube = useCallback(() => {
    soundEngine.unlockFromGesture();
    if (isAnimating || isPaused || won || session.extraTubeUsed) return;

    soundEngine.playSelect();
    setSelectedTube(null);
    setHintMove(null);

    onSessionChange({
      ...session,
      tubes: [...cloneTubes(session.tubes), []],
      extraTubeUsed: true,
    });
    showToast('Added 1 extra empty tube!');
  }, [isAnimating, isPaused, won, session, onSessionChange, showToast]);

  // Keyboard shortcuts for full accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPaused || won) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        onPause();
        return;
      }
      if (e.key.toLowerCase() === 'u' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        handleHint();
        return;
      }
      if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        onRestart();
        return;
      }

      // Number keys 1..9 for direct tube selection
      if (/^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < session.tubes.length) {
          handleSelectTube(idx);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPaused, won, session.tubes.length, onPause, handleUndo, handleHint, onRestart, handleSelectTube]);

  const levelTitle =
    session.mode === 'daily'
      ? `Daily Challenge · ${session.dateKey ?? ''}`
      : `Level ${session.levelNumber} · ${difficulty}`;

  return (
    <div
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden text-[#F4F7FF]"
      style={{ backgroundColor: theme.sceneBg }}
    >
      {/* Top Compact HUD */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 pt-[max(0.65rem,env(safe-area-inset-top))] pb-2 sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#F6F3FF] transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#45D6E8] sm:h-11 sm:w-11"
          >
            <Pause className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
              {levelTitle}
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300 sm:gap-2 sm:text-xs">
              <span className="font-mono tabular-nums">Moves: {session.moves}</span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span className="font-mono tabular-nums" style={{ color: theme.accentSecondary }}>
                Par: {session.parMoves}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-slate-100 transition hover:brightness-115 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:h-11 sm:w-11"
            style={{ backgroundColor: `${theme.bgSecondary}E6` }}
          >
            {sfxEnabled ? (
              <Volume2 className="h-4 w-4 text-sky-400 sm:h-5 sm:w-5" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400 sm:h-5 sm:w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Turn music off' : 'Turn music on'}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:h-11 sm:w-11 ${
              musicEnabled
                ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                : 'border-white/15 text-slate-400 hover:brightness-115'
            }`}
            style={musicEnabled ? undefined : { backgroundColor: `${theme.bgSecondary}E6` }}
          >
            <Music className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </header>

      {/* Screen-reader & keyboard-only accessible tube controls */}
      <nav
        aria-label="Keyboard tube selection"
        className="sr-only focus-within:not-sr-only focus-within:relative focus-within:z-30 focus-within:mx-auto focus-within:flex focus-within:flex-wrap focus-within:justify-center focus-within:gap-1.5 focus-within:rounded-xl focus-within:bg-[#1C2340] focus-within:p-2"
      >
        {session.tubes.map((t, i) => {
          const topDef = t.length > 0 ? getLiquidColor(t[t.length - 1]) : null;
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleSelectTube(i)}
              className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-mono text-white focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              Tube {i + 1}: {t.length === 0 ? 'Empty' : `${t.length}/${TUBE_CAPACITY} ${topDef?.name}`}
            </button>
          );
        })}
      </nav>

      {/* 3D Viewport Centerpiece */}
      <main className="relative flex-1 overflow-hidden">
        <WaterSortScene
          tubes={session.tubes}
          selectedTube={selectedTube}
          hintMove={hintMove}
          invalidShake={invalidShake}
          pendingPour={pendingPour}
          theme={theme}
          showSymbols={showSymbols}
          reducedMotion={reducedMotion}
          isPaused={isPaused}
          isWon={won}
          onSelectTube={handleSelectTube}
          onPourAnimationComplete={handlePourAnimationComplete}
        />

        {/* Non-intrusive Feedback / Dead-end Banner */}
        {(feedbackMsg || deadEnd) && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-4"
          >
            <div
              className="rounded-xl border border-white/20 px-4 py-2 text-center text-xs font-medium text-[#F6F3FF] shadow-lg sm:text-sm"
              style={{ backgroundColor: `${theme.bgSecondary}F0` }}
            >
              {feedbackMsg ??
                'No productive moves remaining — use Undo, +Tube, or Restart.'}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Action Dock */}
      <footer className="relative z-20 mx-auto flex w-full max-w-2xl items-center justify-center px-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-1 sm:px-6 sm:pb-5">
        <div
          className="grid w-full grid-cols-5 gap-1 rounded-2xl border border-white/15 p-1.5 shadow-2xl sm:gap-2 sm:p-2"
          style={{ backgroundColor: `${theme.bgSecondary}EB` }}
        >
          <button
            type="button"
            disabled={isAnimating || session.history.length === 0}
            onClick={handleUndo}
            aria-label={`Undo last move (${session.history.length} available)`}
            className="flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium text-slate-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[48px] sm:flex-row sm:gap-2 sm:px-2 sm:text-xs"
          >
            <Undo2 className="h-4 w-4 text-sky-400 shrink-0" />
            <span className="whitespace-nowrap">Undo</span>
          </button>

          <button
            type="button"
            disabled={isAnimating}
            onClick={() => {
              soundEngine.unlockFromGesture();
              soundEngine.playClick();
              onRestart();
            }}
            aria-label="Restart level"
            className="flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium text-slate-100 transition hover:bg-white/10 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[48px] sm:flex-row sm:gap-2 sm:px-2 sm:text-xs"
          >
            <RotateCcw className="h-4 w-4 text-slate-200 shrink-0" />
            <span className="whitespace-nowrap">Restart</span>
          </button>

          <button
            type="button"
            disabled={isAnimating || won}
            onClick={handleHint}
            aria-label="Show hint move"
            className="flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium text-slate-100 transition hover:bg-white/10 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[48px] sm:flex-row sm:gap-2 sm:px-2 sm:text-xs"
          >
            <Lightbulb className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="whitespace-nowrap">Hint</span>
          </button>

          <button
            type="button"
            disabled={isAnimating || won || session.extraTubeUsed}
            onClick={handleExtraTube}
            aria-label={
              session.extraTubeUsed ? 'Extra tube already used' : 'Add extra empty tube'
            }
            className="flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium text-slate-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[48px] sm:flex-row sm:gap-2 sm:px-2 sm:text-xs"
          >
            <Plus className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="whitespace-nowrap">
              {session.extraTubeUsed ? 'Used' : '+Tube'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlockFromGesture();
              soundEngine.playClick();
              onToggleSymbols();
            }}
            aria-label={showSymbols ? 'Hide accessibility symbols' : 'Show accessibility symbols'}
            className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[48px] sm:flex-row sm:gap-2 sm:px-2 sm:text-xs ${
              showSymbols
                ? 'bg-violet-500/25 text-violet-200'
                : 'text-slate-100 hover:bg-white/10'
            }`}
          >
            <Shapes className="h-4 w-4 text-violet-300 shrink-0" />
            <span className="whitespace-nowrap">Symbols</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
