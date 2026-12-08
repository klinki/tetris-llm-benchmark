import { PIECE_TYPES, type PieceType } from "./piece.js";

export type Rng = () => number;

/** Guideline 7-bag randomizer: every piece appears exactly once per bag. */
export class Bag {
  private pieces: PieceType[] = [];

  constructor(private readonly rng: Rng = Math.random) {}

  next(): PieceType {
    if (this.pieces.length === 0) this.refill();
    return this.pieces.pop() as PieceType;
  }

  private refill(): void {
    this.pieces = [...PIECE_TYPES];
    for (let i = this.pieces.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.rng() * (i + 1));
      [this.pieces[i], this.pieces[j]] = [this.pieces[j], this.pieces[i]];
    }
  }
}
