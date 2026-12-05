import { PIECE_TYPES, type PieceType } from './pieces.js';

/** Source of randomness; injectable so tests can be deterministic. */
export type RandomFn = () => number;

/**
 * 7-bag randomizer: every bag contains each tetromino exactly once in a random
 * order, which keeps droughts and floods short (Tetris Guideline).
 */
export class BagRandomizer {
  private bag: PieceType[] = [];

  constructor(private readonly random: RandomFn = Math.random) {}

  /** Next piece type, refilling and shuffling the bag when it runs dry. */
  next(): PieceType {
    if (this.bag.length === 0) this.refill();
    return this.bag.pop() as PieceType;
  }

  private refill(): void {
    this.bag = [...PIECE_TYPES];
    // Fisher-Yates shuffle.
    for (let i = this.bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
    }
  }
}
