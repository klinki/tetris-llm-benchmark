import { PIECE_TYPES, type PieceType } from "./pieces.js";

/** Returns a number in [0, 1), like Math.random. */
export type Random = () => number;

/** Endless piece sequence made of shuffled bags of all seven pieces. */
export class PieceQueue {
  private readonly pieces: PieceType[] = [];

  constructor(
    private readonly random: Random,
    private readonly previewCount: number,
  ) {
    this.refill();
  }

  /** The upcoming pieces, soonest first. */
  get preview(): readonly PieceType[] {
    return this.pieces.slice(0, this.previewCount);
  }

  next(): PieceType {
    const piece = this.pieces.shift()!;
    this.refill();
    return piece;
  }

  private refill(): void {
    while (this.pieces.length < this.previewCount + 1) {
      this.pieces.push(...this.shuffledBag());
    }
  }

  private shuffledBag(): PieceType[] {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }
}
