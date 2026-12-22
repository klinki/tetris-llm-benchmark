import { PIECE_TYPES, type PieceType } from './pieces.js';

export interface PieceSource {
  next(): PieceType;
  peek(count: number): readonly PieceType[];
}

/** 7-bag randomizer: pieces are dealt in shuffled sets of all seven types. */
export class Bag implements PieceSource {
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
    while (this.queue.length < count) this.queue.push(...this.shuffledSet());
  }

  private shuffledSet(): PieceType[] {
    const set: PieceType[] = [...PIECE_TYPES];
    for (let i = set.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [set[i], set[j]] = [set[j], set[i]];
    }
    return set;
  }
}
