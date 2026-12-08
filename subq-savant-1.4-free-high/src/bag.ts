import { PIECE_TYPES, type PieceType } from './pieces.js';

export type RandomSource = () => number;

/** Guideline 7-bag randomizer: every piece appears once per shuffled bag. */
export class SevenBag {
  private queue: PieceType[] = [];

  constructor(private readonly random: RandomSource = Math.random) {}

  next(): PieceType {
    if (this.queue.length === 0) this.refill();
    return this.queue.pop() as PieceType;
  }

  reset(): void {
    this.queue = [];
  }

  private refill(): void {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.queue = bag;
  }
}
