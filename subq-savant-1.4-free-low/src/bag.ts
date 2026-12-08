import { PIECE_TYPES, type PieceType } from './pieces.js';

export type Random = () => number;

/**
 * Guideline 7-bag randomizer: each bag contains every piece exactly once,
 * shuffled, and a new bag starts when the previous one runs out.
 */
export class Bag {
  private pieces: PieceType[] = [];

  constructor(private readonly random: Random = Math.random) {}

  next(): PieceType {
    if (this.pieces.length === 0) this.refill();
    return this.pieces.pop()!;
  }

  private refill(): void {
    this.pieces = [...PIECE_TYPES];
    for (let i = this.pieces.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [this.pieces[i], this.pieces[j]] = [this.pieces[j]!, this.pieces[i]!];
    }
  }
}
