export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

/** A cell of a piece: `[x, y]` inside its bounding box, y grows downwards. */
export type Cell = readonly [number, number];

/** 0 = spawn, 1 = clockwise, 2 = upside down, 3 = counter-clockwise. */
export type Rotation = 0 | 1 | 2 | 3;

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export const COLORS: Record<PieceType, string> = {
  I: '#00b8d9',
  J: '#3d6fd8',
  L: '#f08a24',
  O: '#f2c417',
  S: '#3fbf4f',
  T: '#a24bd6',
  Z: '#e0443e',
};

/** Size of the square bounding box and the cells of the spawn orientation. */
const SPAWN: Record<PieceType, { size: number; cells: Cell[] }> = {
  I: { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  J: { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
  O: { size: 3, cells: [[1, 0], [2, 0], [1, 1], [2, 1]] },
  S: { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  T: { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  Z: { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
};

/** Rotates cells clockwise inside a `size` x `size` box. */
function rotateCells(cells: readonly Cell[], size: number): Cell[] {
  return cells.map(([x, y]) => [size - 1 - y, x] as const);
}

function buildRotations(type: PieceType): Cell[][] {
  const { size, cells } = SPAWN[type];
  // The O piece does not move when rotated.
  if (type === 'O') return [cells, cells, cells, cells];
  const rotations = [cells];
  for (let i = 1; i < 4; i++) rotations.push(rotateCells(rotations[i - 1], size));
  return rotations;
}

const ROTATIONS: Record<PieceType, Cell[][]> = {
  I: buildRotations('I'),
  J: buildRotations('J'),
  L: buildRotations('L'),
  O: buildRotations('O'),
  S: buildRotations('S'),
  T: buildRotations('T'),
  Z: buildRotations('Z'),
};

export function getCells(type: PieceType, rotation: Rotation): readonly Cell[] {
  return ROTATIONS[type][rotation];
}

/** Value stored in the board for a locked piece (0 means empty). */
export function pieceValue(type: PieceType): number {
  return PIECE_TYPES.indexOf(type) + 1;
}

export function colorOf(value: number): string {
  return COLORS[PIECE_TYPES[value - 1]];
}
