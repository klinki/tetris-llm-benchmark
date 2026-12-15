import { PIECE_TYPES, type PieceType } from './tetromino.js';

/**
 * Guideline 7-bag randomizer: every bag is a shuffled set of all seven
 * tetrominoes, so the player never waits more than 12 pieces for a shape
 * and never gets more than two of the same shape in a row across a bag edge.
 */
export class SevenBag {
  private readonly rng: () => number;
  private bag: PieceType[] = [];

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  next(): PieceType {
    if (this.bag.length === 0) this.refill();
    return this.bag.pop() as PieceType;
  }

  private refill(): void {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const roll = this.rng();
      const j = Math.min(i, Math.floor(roll * (i + 1)));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.bag = bag;
  }
}
