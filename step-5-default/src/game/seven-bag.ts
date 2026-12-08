import { PIECE_TYPES, type PieceType, type RandomSource } from './constants.js';

/** A Fisher-Yates shuffled 7-bag randomizer. */
export class SevenBagRandomizer {
  private readonly random: RandomSource;
  private bag: PieceType[] = [];

  constructor(random: RandomSource = Math.random) {
    this.random = random;
  }

  next(): PieceType {
    if (this.bag.length === 0) this.refill();
    // refill() always fills the bag, so this assertion is safe.
    return this.bag.shift() as PieceType;
  }

  private refill(): void {
    this.bag = [...PIECE_TYPES];
    for (let index = this.bag.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(this.random() * (index + 1));
      [this.bag[index], this.bag[swapIndex]] = [this.bag[swapIndex] as PieceType, this.bag[index] as PieceType];
    }
  }
}
