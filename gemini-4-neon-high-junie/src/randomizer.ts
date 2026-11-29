import { PIECE_TYPES } from './tetrominoes.js';
import type { PieceType } from './types.js';

/**
 * Tetris Guideline 7-bag Random Generator.
 * Every 7 pieces form a complete permutation of all 7 tetrominoes.
 */
export class BagRandomizer {
  private readonly rng: () => number;
  private queue: PieceType[] = [];

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  reset(): void {
    this.queue = [];
    this.ensure(14);
  }

  next(): PieceType {
    this.ensure(7);
    return this.queue.shift()!;
  }

  peek(count: number): PieceType[] {
    this.ensure(count);
    return this.queue.slice(0, count);
  }

  private ensure(minLength: number): void {
    while (this.queue.length < minLength) {
      this.queue.push(...this.createBag());
    }
  }

  private createBag(): PieceType[] {
    const bag: PieceType[] = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = bag[i]!;
      bag[i] = bag[j]!;
      bag[j] = tmp;
    }
    return bag;
  }
}
