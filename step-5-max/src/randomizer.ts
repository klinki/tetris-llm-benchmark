import { PIECE_TYPES } from './pieces.js';
import type { PieceType } from './types.js';

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  return items;
}

/** A fresh shuffled bag guarantees each piece appears once every seven draws. */
export class BagRandomizer {
  private bag: PieceType[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  next(): PieceType {
    if (this.bag.length === 0) this.bag = shuffle([...PIECE_TYPES], this.random);
    return this.bag.pop() as PieceType;
  }

  reset(): void {
    this.bag = [];
  }
}

/** Small deterministic PRNG used by tests and useful for reproducible games. */
export function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let mixed = value;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
