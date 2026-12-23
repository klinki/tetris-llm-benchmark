import { PIECE_TYPES } from './pieces.js';
import type { PieceType } from './types.js';

export class SevenBag {
  private bag: PieceType[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  next(): PieceType {
    if (this.bag.length === 0) {
      this.bag = [...PIECE_TYPES];
      for (let index = this.bag.length - 1; index > 0; index -= 1) {
        const other = Math.floor(this.random() * (index + 1));
        [this.bag[index], this.bag[other]] = [this.bag[other]!, this.bag[index]!];
      }
    }

    return this.bag.shift()!;
  }
}
