// Tetromino definitions: shapes, colors, SRS wall kicks and the 7-bag randomizer.

export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Rotation = 0 | 1 | 2 | 3;
/** Cell offset [x, y] inside the piece bounding box. */
export type CellCoord = readonly [number, number];

export const PIECE_TYPES: PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export const PIECE_COLORS: Record<PieceType, string> = {
  I: '#00e5e5',
  J: '#3b6dff',
  L: '#ff9d2e',
  O: '#ffd500',
  S: '#3ddc4a',
  T: '#b14aed',
  Z: '#ff4d4d',
};

function rotateCW(cells: CellCoord[], box: number): CellCoord[] {
  return cells.map(([x, y]) => [box - 1 - y, x] as CellCoord);
}

function rotations(base: CellCoord[], box: number): CellCoord[][] {
  const states: CellCoord[][] = [base.slice()];
  for (let i = 1; i < 4; i++) states.push(rotateCW(states[i - 1], box));
  return states;
}

const BASE: Record<PieceType, { cells: CellCoord[]; box: number }> = {
  I: { cells: [[0, 1], [1, 1], [2, 1], [3, 1]], box: 4 },
  J: { cells: [[0, 0], [0, 1], [1, 1], [2, 1]], box: 3 },
  L: { cells: [[2, 0], [0, 1], [1, 1], [2, 1]], box: 3 },
  O: { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], box: 2 },
  S: { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], box: 3 },
  T: { cells: [[1, 0], [0, 1], [1, 1], [2, 1]], box: 3 },
  Z: { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], box: 3 },
};

/** The four rotation states (0 = spawn) of every piece. */
export const SHAPES: Record<PieceType, CellCoord[][]> = {
  I: rotations(BASE.I.cells, BASE.I.box),
  J: rotations(BASE.J.cells, BASE.J.box),
  L: rotations(BASE.L.cells, BASE.L.box),
  O: rotations(BASE.O.cells, BASE.O.box),
  S: rotations(BASE.S.cells, BASE.S.box),
  T: rotations(BASE.T.cells, BASE.T.box),
  Z: rotations(BASE.Z.cells, BASE.Z.box),
};

export function cellsOf(type: PieceType, rotation: Rotation): CellCoord[] {
  return SHAPES[type][rotation];
}

// SRS wall kick data. Offsets are written as the guideline tables do, with
// positive y pointing up; kicksFor() converts them to screen coordinates.
type KickTable = Record<string, CellCoord[]>;

const KICKS_JLSTZ: KickTable = {
  '01': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '10': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '12': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '21': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '23': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '32': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '30': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '03': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const KICKS_I: KickTable = {
  '01': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '10': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '12': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '21': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '23': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '32': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '30': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '03': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

/** Candidate offsets to try when rotating, in screen coordinates (y grows down). */
export function kicksFor(type: PieceType, from: Rotation, to: Rotation): CellCoord[] {
  if (type === 'O') return [[0, 0]];
  const table = type === 'I' ? KICKS_I : KICKS_JLSTZ;
  const raw = table[`${from}${to}`] ?? [[0, 0]];
  return raw.map(([dx, dy]) => [dx, dy === 0 ? 0 : -dy] as CellCoord);
}

/** Guideline 7-bag randomizer: every bag holds each of the seven pieces once. */
export class SevenBag {
  private bag: PieceType[] = [];

  next(): PieceType {
    if (this.bag.length === 0) {
      this.bag = PIECE_TYPES.slice();
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    return this.bag.pop() as PieceType;
  }
}
