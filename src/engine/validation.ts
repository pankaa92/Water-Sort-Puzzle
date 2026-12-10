import { ColorId, Move, TUBE_CAPACITY, Tube } from './types';

export function cloneTubes(tubes: Tube[]): Tube[] {
  return tubes.map((t) => [...t]);
}

export function isTubeEmpty(tube: Tube): boolean {
  return tube.length === 0;
}

export function isTubeMonochromatic(tube: Tube): boolean {
  if (tube.length === 0) return false;
  const first = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== first) return false;
  }
  return true;
}

export function isTubeComplete(tube: Tube): boolean {
  return tube.length === TUBE_CAPACITY && isTubeMonochromatic(tube);
}

export interface TopGroup {
  color: ColorId;
  count: number;
}

export function getTopGroup(tube: Tube): TopGroup | null {
  if (tube.length === 0) return null;
  const topColor = tube[tube.length - 1];
  let count = 1;
  for (let i = tube.length - 2; i >= 0; i--) {
    if (tube[i] === topColor) {
      count++;
    } else {
      break;
    }
  }
  return { color: topColor, count };
}

export type PourRejectionReason =
  | 'same_tube'
  | 'invalid_index'
  | 'source_empty'
  | 'source_complete'
  | 'dest_full'
  | 'color_mismatch';

export function validatePour(
  tubes: Tube[],
  fromIdx: number,
  toIdx: number
): { valid: true; amount: number; color: ColorId } | { valid: false; reason: PourRejectionReason } {
  if (fromIdx === toIdx) {
    return { valid: false, reason: 'same_tube' };
  }
  if (fromIdx < 0 || fromIdx >= tubes.length || toIdx < 0 || toIdx >= tubes.length) {
    return { valid: false, reason: 'invalid_index' };
  }

  const source = tubes[fromIdx];
  const dest = tubes[toIdx];

  if (source.length === 0) {
    return { valid: false, reason: 'source_empty' };
  }
  if (isTubeComplete(source)) {
    return { valid: false, reason: 'source_complete' };
  }
  if (dest.length >= TUBE_CAPACITY) {
    return { valid: false, reason: 'dest_full' };
  }

  const topGroup = getTopGroup(source)!;

  if (dest.length > 0 && dest[dest.length - 1] !== topGroup.color) {
    return { valid: false, reason: 'color_mismatch' };
  }

  const available = TUBE_CAPACITY - dest.length;
  const amount = Math.min(topGroup.count, available);

  return { valid: true, amount, color: topGroup.color };
}

export function canPour(tubes: Tube[], fromIdx: number, toIdx: number): boolean {
  return validatePour(tubes, fromIdx, toIdx).valid;
}

export function executePour(
  tubes: Tube[],
  fromIdx: number,
  toIdx: number
): { tubes: Tube[]; move: Move } | null {
  const check = validatePour(tubes, fromIdx, toIdx);
  if (!check.valid) return null;

  const next = cloneTubes(tubes);
  for (let i = 0; i < check.amount; i++) {
    next[fromIdx].pop();
    next[toIdx].push(check.color);
  }

  return {
    tubes: next,
    move: {
      from: fromIdx,
      to: toIdx,
      amount: check.amount,
      color: check.color,
    },
  };
}

export function isGameWon(tubes: Tube[]): boolean {
  let hasNonEmpty = false;
  for (const tube of tubes) {
    if (tube.length === 0) continue;
    hasNonEmpty = true;
    if (!isTubeComplete(tube)) return false;
  }
  return hasNonEmpty;
}

export function hasAnyProductiveMove(tubes: Tube[]): boolean {
  for (let i = 0; i < tubes.length; i++) {
    const src = tubes[i];
    if (src.length === 0 || isTubeComplete(src)) continue;
    const srcMono = isTubeMonochromatic(src);
    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      if (srcMono && tubes[j].length === 0) continue;
      if (canPour(tubes, i, j)) return true;
    }
  }
  return false;
}

export function calculateStars(moves: number, parMoves: number): number {
  const threeStarLimit = Math.ceil(parMoves * 1.2) + 1;
  const twoStarLimit = Math.ceil(parMoves * 1.65) + 3;
  if (moves <= threeStarLimit) return 3;
  if (moves <= twoStarLimit) return 2;
  return 1;
}
