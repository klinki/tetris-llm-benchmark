/** The seven four-cell shapes and the Super Rotation System (SRS) data. */

export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

export const PIECE_TYPES: readonly PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

/** 0 = spawn, 1 = clockwise, 2 = upside down, 3 = counter-clockwise. */
export type Rotation = 0 | 1 | 2 | 3;

/** [x, y] with x growing to the right and y growing downwards. */
export type Point = readonly [number, number];

/** Spawn orientation of each shape inside its square bounding box. */
const SPAWN_SHAPES: Record<PieceType, readonly string[]> = {
  I: ["....", "####", "....", "...."],
  O: ["##", "##"],
  T: [".#.", "###", "..."],
  S: [".##", "##.", "..."],
  Z: ["##.", ".##", "..."],
  J: ["#..", "###", "..."],
  L: ["..#", "###", "..."],
};

function rotationStates(shape: readonly string[]): readonly (readonly Point[])[] {
  const size = shape.length;
  let cells: Point[] = shape.flatMap((row, y) =>
    [...row].flatMap((char, x): Point[] => (char === "#" ? [[x, y]] : [])),
  );
  const states: Point[][] = [];
  for (let i = 0; i < 4; i++) {
    states.push(cells);
    cells = cells.map(([x, y]) => [size - 1 - y, x]);
  }
  return states;
}

/** Occupied cells, relative to the bounding box, indexed by [type][rotation]. */
export const CELLS = Object.fromEntries(
  PIECE_TYPES.map((type) => [type, rotationStates(SPAWN_SHAPES[type])]),
) as Record<PieceType, ReturnType<typeof rotationStates>>;

// SRS wall kick tables, keyed by "from>to". Offsets are written with y pointing
// down, so their y signs are flipped compared with the published tables.
type KickTable = Record<string, readonly Point[]>;

const JLSTZ_KICKS: KickTable = {
  "0>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "1>0": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "1>2": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "2>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "2>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "3>2": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "3>0": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "0>3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS: KickTable = {
  "0>1": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "1>0": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "1>2": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  "2>1": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "2>3": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "3>2": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "3>0": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "0>3": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function kicks(type: PieceType, from: Rotation, to: Rotation): readonly Point[] {
  return (type === "I" ? I_KICKS : JLSTZ_KICKS)[`${from}>${to}`];
}
