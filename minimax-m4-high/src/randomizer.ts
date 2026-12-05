import { TETROMINO_TYPES, type TetrominoType } from './tetrominoes.js';

/**
 * Guideline 7-bag randomizer: every bag holds each tetromino exactly once and
 * bags are shuffled with the Fisher-Yates algorithm.
 */
export class SevenBag {
  private readonly queue: TetrominoType[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  next(): TetrominoType {
    this.refill(1);
    return this.queue.shift() as TetrominoType;
  }

  /** The next pieces without consuming them. */
  peek(count: number): readonly TetrominoType[] {
    this.refill(count);
    return this.queue.slice(0, count);
  }

  private refill(minimum: number): void {
    while (this.queue.length < minimum) this.queue.push(...this.shuffledBag());
  }

  private shuffledBag(): TetrominoType[] {
    const bag = [...TETROMINO_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }
}
