import { PIECE_TYPES, type PieceType } from './constants.js';

/** Guideline 7-bag randomizer: each bag of 7 contains every piece exactly once. */
export class SevenBag {
  private bag: PieceType[] = [];

  constructor(private readonly rng: () => number = Math.random) {}

  next(): PieceType {
    if (this.bag.length === 0) {
      this.refill();
    }
    return this.bag.pop()!;
  }

  private refill(): void {
    const pieces = [...PIECE_TYPES];
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    this.bag = pieces;
  }
}
