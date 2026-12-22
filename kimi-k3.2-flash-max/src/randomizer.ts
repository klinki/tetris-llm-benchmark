import { TETROMINO_TYPES } from './pieces.js';
import type { TetrominoType } from './types.js';

/** Deterministic Mulberry32 PRNG, useful for reproducible games and tests. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffledBag(random: () => number): TetrominoType[] {
  const bag = [...TETROMINO_TYPES];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

/** Guideline 7-bag randomizer: every bag is a permutation of all seven pieces. */
export class BagRandomizer {
  private upcoming: TetrominoType[] = [];
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  next(): TetrominoType {
    if (this.upcoming.length === 0) this.upcoming.push(...shuffledBag(this.random));
    return this.upcoming.shift()!;
  }

  peek(count = 1): TetrominoType[] {
    while (this.upcoming.length < count) {
      this.upcoming.push(...shuffledBag(this.random));
    }
    return this.upcoming.slice(0, count);
  }

  remaining(): TetrominoType[] {
    return [...this.upcoming];
  }

  reset(): void {
    this.upcoming = [];
  }
}
