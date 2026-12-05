export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

/** 0 is the spawn orientation, 1 to 3 are successive clockwise quarter turns. */
export type Rotation = 0 | 1 | 2 | 3;

/** A cell as [column, row]. */
export type Cell = readonly [number, number];

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

/** One colour per shape, as the Guideline assigns them. */
export const COLORS: Readonly<Record<PieceType, string>> = {
  I: '#22d3ee',
  J: '#3b82f6',
  L: '#f97316',
  O: '#facc15',
  S: '#22c55e',
  T: '#a855f7',
  Z: '#ef4444',
};

/**
 * The cells of every piece in every rotation state, relative to the top-left
 * corner of its bounding box. The boxes are 4x4 for I and 3x3 for the rest,
 * which is what the Super Rotation System defines its kicks against.
 */
const SHAPES: Readonly<Record<PieceType, readonly (readonly Cell[])[]>> = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]],
  ],
};

/** Side length of the bounding box a piece rotates inside. */
export function sizeOf(type: PieceType): number {
  return type === 'I' ? 4 : 3;
}

export function cellsOf(type: PieceType, rotation: Rotation): readonly Cell[] {
  return SHAPES[type][rotation];
}

/** The eight turns a piece can make: a quarter turn clockwise or anti-clockwise from any state. */
type KickTable = Readonly<Record<Rotation, readonly Cell[]>>;

/**
 * The Super Rotation System kick tables are published with y pointing up, so
 * `toGrid` flips them for the grid, where rows grow downward. Each entry lists
 * the offsets to try, in order, for a turn out of that rotation state.
 */
function toGrid(offsets: readonly (readonly [number, number])[]): readonly Cell[] {
  // Negating y would turn 0 into -0, so zero is left alone.
  return offsets.map(([x, y]) => [x, y === 0 ? 0 : -y] as const);
}

const JLSTZ_CLOCKWISE: KickTable = {
  0: toGrid([[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]),
  1: toGrid([[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]),
  2: toGrid([[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]),
  3: toGrid([[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]),
};

const JLSTZ_ANTICLOCKWISE: KickTable = {
  0: toGrid([[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]),
  1: toGrid([[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]),
  2: toGrid([[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]),
  3: toGrid([[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]),
};

const I_CLOCKWISE: KickTable = {
  0: toGrid([[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]),
  1: toGrid([[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]),
  2: toGrid([[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]]),
  3: toGrid([[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]),
};

const I_ANTICLOCKWISE: KickTable = {
  0: toGrid([[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]),
  1: toGrid([[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]]),
  2: toGrid([[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]),
  3: toGrid([[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]),
};

const NO_KICK: readonly Cell[] = [[0, 0]];

/**
 * The offsets to try, in order, when a quarter turn out of `from` does not fit
 * in place. The first entry is always the turn without an offset.
 */
export function kicksFor(type: PieceType, from: Rotation, clockwise: boolean): readonly Cell[] {
  if (type === 'O') return NO_KICK;
  if (type === 'I') return (clockwise ? I_CLOCKWISE : I_ANTICLOCKWISE)[from];
  return (clockwise ? JLSTZ_CLOCKWISE : JLSTZ_ANTICLOCKWISE)[from];
}
