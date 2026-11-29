import { PIECE_TYPES } from "./constants.js";
import type { PieceType } from "./types.js";

export type RandomFn = () => number;

export class SevenBagRandomizer {
  private queue: PieceType[] = [];
  private readonly rng: RandomFn;

  constructor(rng: RandomFn = Math.random) {
    this.rng = rng;
  }

  public next(): PieceType {
    this.ensureCapacity(1);
    return this.queue.shift()!;
  }

  public peek(count: number): PieceType[] {
    this.ensureCapacity(count);
    return this.queue.slice(0, count);
  }

  public reset(): void {
    this.queue = [];
  }

  private ensureCapacity(minSize: number): void {
    while (this.queue.length < minSize) {
      this.queue.push(...this.generateBag());
    }
  }

  private generateBag(): PieceType[] {
    const bag: PieceType[] = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      const tmp = bag[i]!;
      bag[i] = bag[j]!;
      bag[j] = tmp;
    }
    return bag;
  }
}
