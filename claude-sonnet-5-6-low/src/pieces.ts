/** Piece shapes and Super Rotation System (SRS) data. Coordinates are [x, y] with y pointing down. */

export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
/** 0 = spawn, 1 = clockwise, 2 = upside down, 3 = anticlockwise. */
export type Rotation = 0 | 1 | 2 | 3;
export type Offset = readonly [number, number];

export const PIECE_TYPES: readonly PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

const SPAWN_SHAPES: Record<PieceType, { size: number; cells: readonly Offset[] }> = {
  I: { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  O: { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  T: { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  S: { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  Z: { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  J: { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
};

function rotations({ size, cells }: { size: number; cells: readonly Offset[] }): readonly (readonly Offset[])[] {
  const states = [cells];
  for (let i = 1; i < 4; i++) {
    states.push(states[i - 1]!.map(([x, y]): Offset => [size - 1 - y, x]));
  }
  return states;
}

/** Cells of every piece in every rotation, precomputed once. */
export const SHAPES = Object.fromEntries(
  PIECE_TYPES.map((type) => [type, rotations(SPAWN_SHAPES[type])]),
) as Record<PieceType, readonly (readonly Offset[])[]>;

// Wall kick tables keyed by "from>to", already converted to y-down.
type KickTable = Record<string, readonly Offset[]>;

const JLSTZ_KICKS: KickTable = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS: KickTable = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function kicks(type: PieceType, from: Rotation, to: Rotation): readonly Offset[] {
  if (type === 'O') return [[0, 0]];
  return (type === 'I' ? I_KICKS : JLSTZ_KICKS)[`${from}>${to}`]!;
}
