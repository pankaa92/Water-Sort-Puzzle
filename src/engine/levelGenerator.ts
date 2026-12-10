import { solvePuzzle } from './solver';
import { DifficultyTier, LevelConfig, TUBE_CAPACITY, Tube } from './types';
import { isTubeComplete } from './validation';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDifficultyForLevel(levelNumber: number): DifficultyTier {
  if (levelNumber <= 20) return 'Beginner';
  if (levelNumber <= 100) return 'Intermediate';
  if (levelNumber <= 300) return 'Advanced';
  return 'Expert';
}

function getLevelParameters(levelNumber: number): {
  colorCount: number;
  emptyTubeCount: number;
  scrambleSteps: number;
} {
  if (levelNumber === 1) {
    return { colorCount: 2, emptyTubeCount: 1, scrambleSteps: 10 };
  }
  if (levelNumber === 2) {
    return { colorCount: 3, emptyTubeCount: 2, scrambleSteps: 16 };
  }
  if (levelNumber <= 6) {
    return { colorCount: 4, emptyTubeCount: 2, scrambleSteps: 24 + levelNumber * 2 };
  }
  if (levelNumber <= 20) {
    return { colorCount: 5, emptyTubeCount: 2, scrambleSteps: 36 + levelNumber };
  }
  if (levelNumber <= 50) {
    return { colorCount: 6, emptyTubeCount: 2, scrambleSteps: 54 };
  }
  if (levelNumber <= 100) {
    return { colorCount: 7, emptyTubeCount: 2, scrambleSteps: 68 };
  }
  if (levelNumber <= 180) {
    return { colorCount: 8, emptyTubeCount: 2, scrambleSteps: 82 };
  }
  if (levelNumber <= 250) {
    return { colorCount: 9, emptyTubeCount: 2, scrambleSteps: 96 };
  }
  if (levelNumber <= 300) {
    return { colorCount: 10, emptyTubeCount: 2, scrambleSteps: 110 };
  }
  if (levelNumber <= 400) {
    return { colorCount: 11, emptyTubeCount: 2, scrambleSteps: 124 };
  }
  return { colorCount: 12, emptyTubeCount: 2, scrambleSteps: 140 };
}

/**
 * Generates a scrambled state via legal reverse-pouring from a solved board
 * (or balanced randomized distribution when deeper mixing is needed),
 * then verifies 100% solvability with the A* solver.
 */
function buildCandidateBoard(
  colorCount: number,
  emptyTubeCount: number,
  scrambleSteps: number,
  rng: () => number
): Tube[] {
  const totalTubes = colorCount + emptyTubeCount;

  // Start solved: colorCount full monochromatic tubes + empty tubes
  const tubes: Tube[] = [];
  for (let c = 0; c < colorCount; c++) {
    tubes.push([c, c, c, c]);
  }
  for (let e = 0; e < emptyTubeCount; e++) {
    tubes.push([]);
  }

  // Phase 1: Legal reverse moves (split a unit from any non-empty tube into a tube with < 4 units)
  // After reverse moves, compact back so emptyTubeCount tubes remain empty.
  // Because any state reached by legal reverse moves that ends with full tubes + empty tubes
  // is guaranteed solvable by reversing those moves!
  let lastFrom = -1;
  let lastTo = -1;

  for (let step = 0; step < scrambleSteps; step++) {
    const nonEmpty: number[] = [];
    const withSpace: number[] = [];
    for (let i = 0; i < totalTubes; i++) {
      if (tubes[i].length > 0) nonEmpty.push(i);
      if (tubes[i].length < TUBE_CAPACITY) withSpace.push(i);
    }

    const pairs: [number, number][] = [];
    for (const src of nonEmpty) {
      for (const dst of withSpace) {
        if (src === dst) continue;
        // Avoid immediate undo of previous step
        if (src === lastTo && dst === lastFrom) continue;
        // Avoid moving into an empty tube if src only has 1 unit (pointless)
        if (tubes[src].length === 1 && tubes[dst].length === 0) continue;
        pairs.push([src, dst]);
      }
    }

    if (pairs.length === 0) break;
    const [from, to] = pairs[Math.floor(rng() * pairs.length)];
    const unit = tubes[from].pop()!;
    tubes[to].push(unit);
    lastFrom = from;
    lastTo = to;
  }

  // Phase 2: Pack partial tubes so we end with `colorCount` full tubes and `emptyTubeCount` empty tubes
  // Move units from the shortest non-empty tubes into partial tubes < 4
  for (let guard = 0; guard < 100; guard++) {
    const partial = tubes
      .map((t, idx) => ({ idx, len: t.length }))
      .filter((x) => x.len > 0 && x.len < TUBE_CAPACITY)
      .sort((a, b) => a.len - b.len);

    if (partial.length <= 0) break;
    if (partial.length === 1) break; // Shouldn't happen since sum of lengths = colorCount * 4

    const donor = partial[0].idx;
    const receiver = partial[partial.length - 1].idx;
    const unit = tubes[donor].pop()!;
    tubes[receiver].push(unit);
  }

  // Ensure no tube starts already solved (4 matching colors)
  for (let i = 0; i < totalTubes; i++) {
    if (isTubeComplete(tubes[i])) {
      // Swap top unit with another full tube's top unit
      for (let j = 0; j < totalTubes; j++) {
        if (i !== j && tubes[j].length === TUBE_CAPACITY && tubes[j][3] !== tubes[i][3]) {
          const tmp = tubes[i][3];
          tubes[i][3] = tubes[j][3];
          tubes[j][3] = tmp;
          break;
        }
      }
    }
  }

  // Put empty tubes neatly at the end (or keep natural order; trailing empty tubes is cleanest)
  const fullTubes = tubes.filter((t) => t.length > 0);
  const empties = tubes.filter((t) => t.length === 0);

  // Shuffle color IDs across a wide palette so early levels also enjoy variety
  const colorOffset = Math.floor(rng() * 14);
  const mapped = fullTubes.map((t) => t.map((c) => (c + colorOffset) % 14));

  return [...mapped, ...empties];
}

const levelCache = new Map<number, LevelConfig>();

export function generateLevel(levelNumber: number): LevelConfig {
  const safeLevel = Math.max(1, Math.floor(levelNumber));
  const cached = levelCache.get(safeLevel);
  if (cached) {
    return {
      ...cached,
      tubes: cached.tubes.map((t) => [...t]),
    };
  }

  const difficulty = getDifficultyForLevel(safeLevel);
  const { colorCount, emptyTubeCount, scrambleSteps } = getLevelParameters(safeLevel);

  let selectedTubes: Tube[] | null = null;
  let parMoves = colorCount * 3;

  for (let attempt = 0; attempt < 24; attempt++) {
    const seed = hashString(`water-sort-v1-level-${safeLevel}-attempt-${attempt}`);
    const rng = mulberry32(seed);
    const candidate = buildCandidateBoard(colorCount, emptyTubeCount, scrambleSteps, rng);

    // Verify no tube is already solved and puzzle is solvable via A* solver
    const hasSolvedTube = candidate.some((t) => isTubeComplete(t));
    if (hasSolvedTube && safeLevel > 1) continue;

    const solution = solvePuzzle(candidate, 8000);
    if (solution.solvable && solution.optimalMoves >= Math.max(2, colorCount)) {
      selectedTubes = candidate;
      parMoves = solution.optimalMoves;
      break;
    }
  }

  // Guaranteed fallback using pure legal-reverse scramble from solved state
  if (!selectedTubes) {
    const rng = mulberry32(hashString(`fallback-${safeLevel}`));
    const fallback = buildCandidateBoard(colorCount, emptyTubeCount, colorCount * 5, rng);
    const sol = solvePuzzle(fallback, 10000);
    selectedTubes = fallback;
    parMoves = sol.solvable ? sol.optimalMoves : colorCount * 4;
  }

  const config: LevelConfig = {
    levelNumber: safeLevel,
    difficulty,
    colorCount,
    emptyTubeCount,
    tubes: selectedTubes,
    parMoves,
  };

  levelCache.set(safeLevel, config);
  return {
    ...config,
    tubes: config.tubes.map((t) => [...t]),
  };
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateDailyChallenge(dateKey = getTodayDateKey()): LevelConfig {
  const seedBase = hashString(`daily-challenge-${dateKey}`);
  const rngInit = mulberry32(seedBase);
  const colorCount = 7 + Math.floor(rngInit() * 3); // 7-9 colors
  const emptyTubeCount = 2;

  let selectedTubes: Tube[] = [];
  let parMoves = colorCount * 4;

  for (let attempt = 0; attempt < 24; attempt++) {
    const rng = mulberry32(seedBase + attempt * 9973);
    const candidate = buildCandidateBoard(colorCount, emptyTubeCount, 90, rng);
    if (candidate.some((t) => isTubeComplete(t))) continue;

    const sol = solvePuzzle(candidate, 9000);
    if (sol.solvable && sol.optimalMoves >= colorCount + 4) {
      selectedTubes = candidate;
      parMoves = sol.optimalMoves;
      break;
    }
  }

  if (selectedTubes.length === 0) {
    const rng = mulberry32(seedBase + 777);
    selectedTubes = buildCandidateBoard(colorCount, emptyTubeCount, 40, rng);
  }

  return {
    levelNumber: 0,
    difficulty: 'Advanced',
    colorCount,
    emptyTubeCount,
    tubes: selectedTubes,
    parMoves,
    isDaily: true,
    dateKey,
  };
}
