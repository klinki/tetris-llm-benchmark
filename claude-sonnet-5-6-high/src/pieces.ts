export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;
export type PieceType = (typeof PIECE_TYPES)[number];

/** 0 = spawn, 1 = clockwise, 2 = upside down, 3 = anticlockwise. */
export type Rotation = 0 | 1 | 2 | 3;

/** [x, y] with y growing downwards. */
export type Point = readonly [x: number, y: number];

interface Shape {
  /** Side of the square box the piece rotates in. */
  size: number;
  cells: readonly Point[];
}

const SPAWN_SHAPES: Record<PieceType, Shape> = {
  I: { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  O: { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  T: { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  S: { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  Z: { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  J: { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
};

function buildRotations({ size, cells }: Shape): readonly (readonly Point[])[] {
  const states = [cells];
  for (let i = 1; i < 4; i++) {
    states.push(states[i - 1]!.map(([x, y]): Point => [size - 1 - y, x]));
  }
  return states;
}

const ROTATIONS = Object.fromEntries(
  PIECE_TYPES.map((type) => [type, buildRotations(SPAWN_SHAPES[type])]),
) as Record<PieceType, readonly (readonly Point[])[]>;

/** Cells of a piece relative to the top-left corner of its rotation box. */
export function cellsOf(type: PieceType, rotation: Rotation): readonly Point[] {
  return ROTATIONS[type][rotation]!;
}

export function boxSize(type: PieceType): number {
  return SPAWN_SHAPES[type].size;
}

/*
 * Super Rotation System wall kicks, keyed by "<from><to>". Offsets are written
 * in the conventional y-up form and flipped when read.
 */
type KickTable = Record<string, readonly Point[]>;

const JLSTZ_KICKS: KickTable = {
  '01': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '10': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '12': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '21': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '23': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '32': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '30': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '03': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const I_KICKS: KickTable = {
  '01': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '10': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '12': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '21': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '23': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '32': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '30': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '03': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

const NO_KICKS: readonly Point[] = [[0, 0]];

/** Offsets to try, in order, when rotating (in board coordinates, y down). */
export function kicksFor(type: PieceType, from: Rotation, to: Rotation): readonly Point[] {
  if (type === 'O') return NO_KICKS;
  const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}${to}`]!.map(([x, y]): Point => [x, -y]);
}
