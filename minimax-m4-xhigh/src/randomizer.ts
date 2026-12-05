import { PIECE_TYPES, type PieceType } from './tetrominoes.js';

/** Returns a number in [0, 1), the same contract as Math.random. */
export type Rng = () => number;

/**
 * The Guideline's 7-bag randomizer: pieces are dealt from shuffled bags that
 * each hold one of every shape, so no shape can go missing for long.
 */
export class SevenBag {
  private readonly pending: PieceType[] = [];

  constructor(private readonly rng: Rng = Math.random) {}

  /** Deals the next piece, refilling the bag when it runs out. */
  next(): PieceType {
    if (this.pending.length === 0) this.refill();
    return this.pending.pop() as PieceType;
  }

  private refill(): void {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.pending.push(...bag);
  }
}
