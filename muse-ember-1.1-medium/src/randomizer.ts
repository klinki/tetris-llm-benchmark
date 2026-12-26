import { PIECE_TYPES, type PieceType } from './pieces.js';

/** Guideline 7-bag randomizer: every bag contains each tetromino exactly once. */
export class BagRandomizer {
  private bag: PieceType[] = [];
  private readonly rng: () => number;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  next(): PieceType {
    if (this.bag.length === 0) this.refill();
    return this.bag.pop() as PieceType;
  }

  private refill(): void {
    this.bag = [...PIECE_TYPES];
    // Fisher-Yates shuffle.
    for (let i = this.bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
    }
  }
}
