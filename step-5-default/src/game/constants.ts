export const BOARD_WIDTH = 10;
export const VISIBLE_ROWS = 20;
export const HIDDEN_ROWS = 2;
export const BOARD_HEIGHT = VISIBLE_ROWS + HIDDEN_ROWS;

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_SCORE = 1;
export const HARD_DROP_SCORE = 2;

export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Rotation = 0 | 1 | 2 | 3;
export type Cell = PieceType | null;
export type Matrix = readonly (readonly number[])[];
export type Direction = -1 | 1;
export type RandomSource = () => number;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export interface PieceDefinition {
  readonly color: string;
  readonly spawnX: number;
  readonly states: readonly Matrix[];
}

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

function matrix(...rows: string[]): Matrix {
  return rows.map((row) => [...row].map((cell) => (cell === '.' ? 0 : 1)));
}

/**
 * SRS spawn states. Coordinates use screen space: x grows right and y grows
 * down. J, L, S, T and Z use a 3x3 box; I uses 4x4; O uses 2x2.
 */
export const PIECES: Record<PieceType, PieceDefinition> = {
  I: {
    color: '#22d3ee',
    spawnX: 3,
    states: [
      matrix('....', 'XXXX', '....', '....'),
      matrix('..X.', '..X.', '..X.', '..X.'),
      matrix('....', '....', 'XXXX', '....'),
      matrix('.X..', '.X..', '.X..', '.X..'),
    ],
  },
  J: {
    color: '#3b82f6',
    spawnX: 3,
    states: [
      matrix('J..', 'JJJ', '...'),
      matrix('.JJ', '.J.', '.J.'),
      matrix('...', 'JJJ', '..J'),
      matrix('.J.', '.J.', 'JJ.'),
    ],
  },
  L: {
    color: '#f97316',
    spawnX: 3,
    states: [
      matrix('..L', 'LLL', '...'),
      matrix('.L.', '.L.', '.LL'),
      matrix('...', 'LLL', 'L..'),
      matrix('LL.', '.L.', '.L.'),
    ],
  },
  O: {
    color: '#facc15',
    spawnX: 4,
    states: [matrix('XX', 'XX'), matrix('XX', 'XX'), matrix('XX', 'XX'), matrix('XX', 'XX')],
  },
  S: {
    color: '#22c55e',
    spawnX: 3,
    states: [
      matrix('.SS', 'SS.', '...'),
      matrix('.S.', '.SS', '..S'),
      matrix('...', '.SS', 'SS.'),
      matrix('S..', 'SS.', '.S.'),
    ],
  },
  T: {
    color: '#a855f7',
    spawnX: 3,
    states: [
      matrix('.T.', 'TTT', '...'),
      matrix('.T.', '.TT', '.T.'),
      matrix('...', 'TTT', '.T.'),
      matrix('.T.', 'TT.', '.T.'),
    ],
  },
  Z: {
    color: '#ef4444',
    spawnX: 3,
    states: [
      matrix('ZZ.', '.ZZ', '...'),
      matrix('..Z', '.ZZ', '.Z.'),
      matrix('...', 'ZZ.', '.ZZ'),
      matrix('.Z.', 'ZZ.', 'Z..'),
    ],
  },
};

// Standard SRS kick tables use positive y upwards. They are converted to
// screen coordinates once, here, so the rest of the engine stays consistent.
const JLSTZ_KICKS_UP: Record<string, readonly Point[]> = {
  '0>1': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  '1>0': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  '1>2': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  '2>1': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  '2>3': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
  '3>2': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  '3>0': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  '0>3': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
};

const I_KICKS_UP: Record<string, readonly Point[]> = {
  '0>1': [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: -1 }, { x: 1, y: 2 }],
  '1>0': [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 1 }, { x: -1, y: -2 }],
  '1>2': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 2 }, { x: 2, y: -1 }],
  '2>1': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: -2 }, { x: -2, y: 1 }],
  '2>3': [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 1 }, { x: -1, y: -2 }],
  '3>2': [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: -1 }, { x: 1, y: 2 }],
  '3>0': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: -2 }, { x: -2, y: 1 }],
  '0>3': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 2 }, { x: 2, y: -1 }],
};

function toScreenSpace(kicks: readonly Point[]): readonly Point[] {
  return kicks.map(({ x, y }) => ({ x, y: -y }));
}

const JLSTZ_KICKS = Object.fromEntries(
  Object.entries(JLSTZ_KICKS_UP).map(([key, kicks]) => [key, toScreenSpace(kicks)]),
) as Record<string, readonly Point[]>;

const I_KICKS = Object.fromEntries(
  Object.entries(I_KICKS_UP).map(([key, kicks]) => [key, toScreenSpace(kicks)]),
) as Record<string, readonly Point[]>;

const NO_KICK: readonly Point[] = [{ x: 0, y: 0 }];

export function getWallKicks(type: PieceType, from: Rotation, to: Rotation): readonly Point[] {
  if (type === 'O') return NO_KICK;
  const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`] ?? NO_KICK;
}

export function createEmptyBoard(): Cell[][] {
  return Array.from({ length: BOARD_HEIGHT }, () => Array<Cell>(BOARD_WIDTH).fill(null));
}
