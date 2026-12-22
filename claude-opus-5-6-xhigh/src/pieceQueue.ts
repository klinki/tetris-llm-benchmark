import { PIECE_TYPES, type PieceType } from "./pieces.js";

/** Endless piece sequence dealt from shuffled bags of all seven pieces. */
export class PieceQueue {
  private readonly pieces: PieceType[] = [];

  constructor(private readonly random: () => number) {}

  next(): PieceType {
    this.fill(1);
    return this.pieces.shift()!;
  }

  peek(count: number): readonly PieceType[] {
    this.fill(count);
    return this.pieces.slice(0, count);
  }

  private fill(count: number): void {
    while (this.pieces.length < count) this.pieces.push(...this.shuffledBag());
  }

  private shuffledBag(): PieceType[] {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }
}
