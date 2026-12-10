import { Move, TUBE_CAPACITY, Tube } from './types';
import {
  cloneTubes,
  getTopGroup,
  isGameWon,
  isTubeComplete,
  isTubeMonochromatic,
  validatePour,
} from './validation';

function canonicalKey(tubes: Tube[]): string {
  return tubes
    .map((t) => (t.length === 0 ? '' : t.join(',')))
    .sort()
    .join('|');
}

function boardHeuristic(tubes: Tube[]): number {
  let score = 0;
  for (const tube of tubes) {
    if (tube.length === 0) {
      score -= 2;
      continue;
    }
    if (isTubeComplete(tube)) {
      score -= 12;
      continue;
    }
    // Reward contiguous bottom runs, penalize color transitions
    let transitions = 0;
    for (let i = 1; i < tube.length; i++) {
      if (tube[i] !== tube[i - 1]) transitions++;
    }
    score += transitions * 5;
  }
  return score;
}

interface SearchNode {
  tubes: Tube[];
  g: number;
  f: number;
  parent: number;
  move: Move | null;
}

function getCandidateMoves(tubes: Tube[]): { move: Move; priority: number }[] {
  const candidates: { move: Move; priority: number }[] = [];
  let usedEmptyDest = false;

  for (let i = 0; i < tubes.length; i++) {
    const src = tubes[i];
    if (src.length === 0 || isTubeComplete(src)) continue;
    const srcMono = isTubeMonochromatic(src);
    const srcTop = getTopGroup(src)!;

    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      const dest = tubes[j];

      // Never pour monochromatic tube into an empty tube
      if (srcMono && dest.length === 0) continue;

      // Only explore at most one empty destination per source tube
      if (dest.length === 0) {
        if (usedEmptyDest) continue;
      }

      const check = validatePour(tubes, i, j);
      if (!check.valid) continue;

      if (dest.length === 0) {
        usedEmptyDest = true;
      }

      let priority = 0;
      const destMono = isTubeMonochromatic(dest);
      const completesDest = dest.length + check.amount === TUBE_CAPACITY && destMono;
      const emptiesSrc = check.amount === src.length;
      const splitsGroup = check.amount < srcTop.count;

      if (completesDest) priority -= 100;
      else if (dest.length > 0 && destMono) priority -= 40;
      else if (dest.length > 0) priority -= 25;

      if (emptiesSrc) priority -= 20;
      if (splitsGroup) priority += 30;
      if (dest.length === 0) priority += 10;

      candidates.push({
        move: { from: i, to: j, amount: check.amount, color: check.color },
        priority,
      });
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  return candidates;
}

export interface SolveResult {
  solvable: boolean;
  moves: Move[];
  optimalMoves: number;
}

export function solvePuzzle(initialTubes: Tube[], maxNodes = 8000): SolveResult {
  if (isGameWon(initialTubes)) {
    return { solvable: true, moves: [], optimalMoves: 0 };
  }

  const visited = new Set<string>();
  visited.add(canonicalKey(initialTubes));

  const nodes: SearchNode[] = [
    {
      tubes: cloneTubes(initialTubes),
      g: 0,
      f: boardHeuristic(initialTubes),
      parent: -1,
      move: null,
    },
  ];

  // Min-heap priority queue of node indices
  const heap: number[] = [0];

  const pushHeap = (idx: number) => {
    heap.push(idx);
    let pos = heap.length - 1;
    while (pos > 0) {
      const parentPos = (pos - 1) >> 1;
      if (nodes[heap[parentPos]].f <= nodes[heap[pos]].f) break;
      const tmp = heap[parentPos];
      heap[parentPos] = heap[pos];
      heap[pos] = tmp;
      pos = parentPos;
    }
  };

  const popHeap = (): number => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let pos = 0;
      while (true) {
        const left = pos * 2 + 1;
        const right = pos * 2 + 2;
        let smallest = pos;
        if (left < heap.length && nodes[heap[left]].f < nodes[heap[smallest]].f) {
          smallest = left;
        }
        if (right < heap.length && nodes[heap[right]].f < nodes[heap[smallest]].f) {
          smallest = right;
        }
        if (smallest === pos) break;
        const tmp = heap[pos];
        heap[pos] = heap[smallest];
        heap[smallest] = tmp;
        pos = smallest;
      }
    }
    return top;
  };

  let expanded = 0;

  while (heap.length > 0 && expanded < maxNodes) {
    const currentIdx = popHeap();
    const current = nodes[currentIdx];
    expanded++;

    const candidates = getCandidateMoves(current.tubes);

    for (const { move } of candidates) {
      const nextTubes = cloneTubes(current.tubes);
      for (let k = 0; k < move.amount; k++) {
        nextTubes[move.from].pop();
        nextTubes[move.to].push(move.color);
      }

      if (isGameWon(nextTubes)) {
        const path: Move[] = [move];
        let trace = currentIdx;
        while (trace !== -1 && nodes[trace].move !== null) {
          path.push(nodes[trace].move!);
          trace = nodes[trace].parent;
        }
        path.reverse();
        return {
          solvable: true,
          moves: path,
          optimalMoves: path.length,
        };
      }

      const key = canonicalKey(nextTubes);
      if (visited.has(key)) continue;
      visited.add(key);

      const g = current.g + 1;
      const h = boardHeuristic(nextTubes);
      const nextIdx = nodes.length;
      nodes.push({
        tubes: nextTubes,
        g,
        f: g * 2 + h,
        parent: currentIdx,
        move,
      });
      pushHeap(nextIdx);
    }
  }

  return { solvable: false, moves: [], optimalMoves: 0 };
}

export function getBestHint(tubes: Tube[]): Move | null {
  const solved = solvePuzzle(tubes, 10000);
  if (solved.solvable && solved.moves.length > 0) {
    return solved.moves[0];
  }
  return null;
}
