export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export const PIECE_COLORS: Readonly<Record<PieceType, string>> = {
  I: '#31d7e8',
  J: '#4a6cf7',
  L: '#f5a524',
  O: '#f5d024',
  S: '#3ddc84',
  T: '#b45cf0',
  Z: '#f05252',
};

/** Horizontal spawn column of each piece's bounding box. */
export const SPAWN_X: Readonly<Record<PieceType, number>> = {
  I: 3,
  J: 3,
  L: 3,
  O: 4,
  S: 3,
  T: 3,
  Z: 3,
};

const SHAPES: Readonly<Record<PieceType, readonly string[]>> = {
  I: ['....', '####', '....', '....'],
  J: ['#..', '###', '...'],
  L: ['..#', '###', '...'],
  O: ['##', '##'],
  S: ['.##', '##.', '...'],
  T: ['.#.', '###', '...'],
  Z: ['##.', '.##', '...'],
};

function parseShape(rows: readonly string[]): Point[] {
  const cells: Point[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '#') cells.push({ x, y });
    }
  });
  return cells;
}

function rotateClockwise(cells: readonly Point[], size: number): Point[] {
  return cells.map((cell) => ({ x: size - 1 - cell.y, y: cell.x }));
}

function buildRotations(): Record<PieceType, readonly Point[][]> {
  const rotations = {} as Record<PieceType, Point[][]>;
  for (const type of PIECE_TYPES) {
    const shape = SHAPES[type];
    const size = shape.length;
    const states: Point[][] = [];
    let cells = parseShape(shape);
    for (let rotation = 0; rotation < 4; rotation++) {
      states.push(cells);
      cells = rotateClockwise(cells, size);
    }
    rotations[type] = states;
  }
  return rotations;
}

const ROTATIONS = buildRotations();
const NO_KICK: readonly Point[] = [{ x: 0, y: 0 }];

export function getRotationCells(type: PieceType, rotation: number): readonly Point[] {
  return ROTATIONS[type][((rotation % 4) + 4) % 4];
}

// SRS wall kick data converted to screen coordinates (y grows downward).
const JLSTZ_KICKS: Readonly<Record<string, readonly Point[]>> = {
  '0>1': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  '1>0': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
  '1>2': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
  '2>1': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  '2>3': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  '3>2': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  '3>0': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  '0>3': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
};

const I_KICKS: Readonly<Record<string, readonly Point[]>> = {
  '0>1': [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 1 }, { x: 1, y: -2 }],
  '1>0': [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: -1 }, { x: -1, y: 2 }],
  '1>2': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: -2 }, { x: 2, y: 1 }],
  '2>1': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 2 }, { x: -2, y: -1 }],
  '2>3': [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: -1 }, { x: -1, y: 2 }],
  '3>2': [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 1 }, { x: 1, y: -2 }],
  '3>0': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: -2 }, { x: 2, y: 1 }],
  '0>3': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 2 }, { x: -2, y: -1 }],
};

export function getKicks(type: PieceType, from: number, to: number): readonly Point[] {
  if (type === 'O') return NO_KICK;
  const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`] ?? NO_KICK;
}
