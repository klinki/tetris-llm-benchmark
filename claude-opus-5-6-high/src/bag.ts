import { PIECE_TYPES, type PieceType } from "./pieces.js";

/** 7-bag randomizer: deals all seven pieces in random order before reshuffling. */
export class Bag {
  private readonly queue: PieceType[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  next(): PieceType {
    this.fill(1);
    return this.queue.shift()!;
  }

  /** The upcoming pieces, without dealing them. */
  peek(count: number): PieceType[] {
    this.fill(count);
    return this.queue.slice(0, count);
  }

  private fill(count: number): void {
    while (this.queue.length < count) this.queue.push(...this.shuffledBag());
  }

  /** Fisher–Yates shuffle. */
  private shuffledBag(): PieceType[] {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j]!, bag[i]!];
    }
    return bag;
  }
}
