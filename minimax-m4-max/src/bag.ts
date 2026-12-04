import { PIECE_TYPES, type PieceType } from "./pieces.js";

/** Endless stream of pieces: shuffled bags of all seven tetrominoes, one bag after another. */
export class Bag {
  /** Pieces that have been shuffled but not yet handed out; the next one is last. */
  private readonly queue: PieceType[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  /** Takes the next piece out of the bag. */
  next(): PieceType {
    if (this.queue.length === 0) this.refill();
    return this.queue.pop()!;
  }

  /** The next `count` pieces in the order they will be dealt, without taking them. */
  peek(count: number): PieceType[] {
    while (this.queue.length < count) this.refill();
    return this.queue.slice(-count).reverse();
  }

  /** Shuffles a full bag onto the front of the queue (Fisher-Yates). */
  private refill(): void {
    const bag: PieceType[] = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.queue.unshift(...bag);
  }
}
