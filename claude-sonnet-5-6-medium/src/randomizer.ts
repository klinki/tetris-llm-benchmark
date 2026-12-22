import { PIECE_TYPES, type PieceType } from "./pieces.js";

export interface Randomizer {
  next(): PieceType;
}

/** 7-bag: every run of seven pieces holds each shape exactly once. */
export class SevenBag implements Randomizer {
  private bag: PieceType[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  next(): PieceType {
    if (this.bag.length === 0) this.refill();
    return this.bag.pop()!;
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
