import { PIECE_TYPES, type PieceType } from "./pieces.js";

/** Anything that can supply the next tetromino. */
export interface PieceSource {
  next(): PieceType;
}

/** Shuffles a copy of the items with the Fisher-Yates algorithm. */
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * The Guideline random generator ("7-bag"): pieces are handed out from bags
 * that each contain all seven tetrominoes in a random order.
 */
export class SevenBag implements PieceSource {
  private bag: PieceType[] = [];
  private index = 0;

  constructor(private readonly random: () => number = Math.random) {}

  next(): PieceType {
    if (this.index >= this.bag.length) {
      this.bag = shuffled(PIECE_TYPES, this.random);
      this.index = 0;
    }
    return this.bag[this.index++];
  }
}
