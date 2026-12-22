import { PIECE_TYPES, type PieceType } from './pieces.js';

/** 7-bag randomizer: every run of seven pieces contains each tetromino once. */
export class Bag {
  private readonly queue: PieceType[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  next(): PieceType {
    this.fill(1);
    return this.queue.shift()!;
  }

  peek(count: number): readonly PieceType[] {
    this.fill(count);
    return this.queue.slice(0, count);
  }

  private fill(count: number): void {
    while (this.queue.length < count) this.queue.push(...this.shuffledPieces());
  }

  private shuffledPieces(): PieceType[] {
    const pieces = [...PIECE_TYPES];
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    return pieces;
  }
}
