import { TETROMINO_TYPES } from './tetromino.js';
import type { TetrominoType } from './types.js';

export type RandomSource = () => number;

/** A standard 7-bag randomizer: every set of seven pieces contains one of each shape. */
export class BagRandomizer {
  private bag: TetrominoType[] = [];

  constructor(private readonly random: RandomSource = Math.random) {}

  next(): TetrominoType {
    if (this.bag.length === 0) {
      this.bag = [...TETROMINO_TYPES];
      for (let index = this.bag.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(this.random() * (index + 1));
        [this.bag[index], this.bag[swapIndex]] = [this.bag[swapIndex]!, this.bag[index]!];
      }
    }
    return this.bag.pop()!;
  }
}
