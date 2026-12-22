// Piece geometry and Super Rotation System (SRS) data.

export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;
export type PieceType = (typeof PIECE_TYPES)[number];

/** 0 = spawn, 1 = clockwise, 2 = upside down, 3 = anticlockwise. */
export type Rotation = 0 | 1 | 2 | 3;

/** Board coordinates: x grows to the right, y grows downwards. */
export type Cell = readonly [x: number, y: number];

/** All four rotations of a piece, given its spawn orientation in a square box. */
function rotations(...rows: string[]): readonly (readonly Cell[])[] {
  const spawn = rows.flatMap((row, y) =>
    [...row].flatMap((mark, x): Cell[] => (mark === '#' ? [[x, y]] : [])),
  );
  const turns: Cell[][] = [spawn];
  while (turns.length < 4) {
    turns.push(turns[turns.length - 1].map(([x, y]): Cell => [rows.length - 1 - y, x]));
  }
  return turns;
}

export const SHAPES: Record<PieceType, readonly (readonly Cell[])[]> = {
  I: rotations('....', '####', '....', '....'),
  O: rotations('##', '##'),
  T: rotations('.#.', '###', '...'),
  S: rotations('.##', '##.', '...'),
  Z: rotations('##.', '.##', '...'),
  J: rotations('#..', '###', '...'),
  L: rotations('..#', '###', '...'),
};

// Wall kick tests keyed by "<from><to>" rotation. They are written as the
// Guideline publishes them, with y pointing UP.
type KickTable = Record<string, readonly Cell[]>;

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

/** Offsets (y up) to try, in order, when rotating a piece. */
export function kickTests(type: PieceType, from: Rotation, to: Rotation): readonly Cell[] {
  if (type === 'O') return [[0, 0]];
  return (type === 'I' ? I_KICKS : JLSTZ_KICKS)[`${from}${to}`];
}
