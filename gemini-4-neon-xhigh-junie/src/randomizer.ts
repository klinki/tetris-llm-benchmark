import { ALL_PIECE_TYPES, NEXT_QUEUE_SIZE, type PieceType } from './types.js';

/**
 * Tetris Guideline 7-bag Random Generator.
 * Each bag contains one of each of the 7 tetrominoes in a uniformly shuffled order.
 */
export class BagRandomizer {
  private readonly rng: () => number;
  private queue: PieceType[] = [];

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
    this.ensureQueue(NEXT_QUEUE_SIZE + 2);
  }

  public next(): PieceType {
    this.ensureQueue(NEXT_QUEUE_SIZE + 2);
    const piece = this.queue.shift()!;
    this.ensureQueue(NEXT_QUEUE_SIZE + 1);
    return piece;
  }

  public peek(count: number = NEXT_QUEUE_SIZE): PieceType[] {
    this.ensureQueue(count);
    return this.queue.slice(0, count);
  }

  public reset(): void {
    this.queue = [];
    this.ensureQueue(NEXT_QUEUE_SIZE + 2);
  }

  private ensureQueue(minLength: number): void {
    while (this.queue.length < minLength) {
      this.pushShuffledBag();
    }
  }

  private pushShuffledBag(): void {
    const bag: PieceType[] = [...ALL_PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = bag[i];
      bag[i] = bag[j];
      bag[j] = tmp;
    }
    this.queue.push(...bag);
  }
}
