import { PIECE_TYPES, type PieceType } from './pieces.js';

/** Guideline 7-bag randomizer: every bag contains each of the seven pieces exactly once. */
export class SevenBag {
  private bag: PieceType[] = [];

  constructor(private readonly random: () => number) {}

  next(): PieceType {
    if (this.bag.length === 0) this.bag = shuffle([...PIECE_TYPES], this.random);
    return this.bag.pop()!;
  }
}

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
