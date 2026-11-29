export const PIECE_TYPES = ["I", "J", "L", "O", "S", "T", "Z"] as const;
export type PieceType = (typeof PIECE_TYPES)[number];
export type Rotation = 0 | 1 | 2 | 3;
export type Point = readonly [x: number, y: number];

export interface Piece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export const COLORS: Record<PieceType, string> = {
  I: "#51d8ed",
  J: "#6489f7",
  L: "#ffa65b",
  O: "#f4d35e",
  S: "#7cdb9a",
  T: "#be8af1",
  Z: "#f3788b",
};

const SPAWN: Record<PieceType, readonly Point[]> = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
  O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
};

type States = readonly [readonly Point[], readonly Point[], readonly Point[], readonly Point[]];

function rotations(type: PieceType): States {
  const initial = SPAWN[type];
  const size = type === "I" ? 4 : 3;
  const turn = (cells: readonly Point[]): readonly Point[] =>
    type === "O" ? cells : cells.map(([x, y]) => [size - 1 - y, x] as Point);
  const right = turn(initial);
  const reverse = turn(right);
  return [initial, right, reverse, turn(reverse)];
}

export const SHAPES = Object.fromEntries(
  PIECE_TYPES.map((type) => [type, rotations(type)]),
) as Record<PieceType, States>;

// SRS uses positive Y upwards. The engine converts to board coordinates.
const JLSTZ_KICKS: Record<string, readonly Point[]> = {
  "0>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "1>0": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "1>2": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "2>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "2>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "3>2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "3>0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "0>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const I_KICKS: Record<string, readonly Point[]> = {
  "0>1": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  "1>0": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  "1>2": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  "2>1": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  "2>3": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  "3>2": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  "3>0": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  "0>3": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

export function kickTests(type: PieceType, from: Rotation, to: Rotation): readonly Point[] {
  if (type === "O") return [[0, 0]];
  return (type === "I" ? I_KICKS : JLSTZ_KICKS)[`${from}>${to}`] ?? [];
}

export function cellsOf(piece: Piece): Point[] {
  return SHAPES[piece.type][piece.rotation].map(([x, y]) => [piece.x + x, piece.y + y]);
}

export class SevenBag {
  private bag: PieceType[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  next(): PieceType {
    if (this.bag.length === 0) {
      this.bag = [...PIECE_TYPES];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j]!, this.bag[i]!];
      }
    }
    return this.bag.pop()!;
  }
}
