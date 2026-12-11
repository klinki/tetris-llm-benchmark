export type Point = readonly [number, number];
export type Turn = 1 | -1;
export interface Piece {
  shape: Shape;
  x: number;
  y: number;
  angle: number;
}

const start = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
} as const;
export type Shape = keyof typeof start;
export const shapes = Object.keys(start) as Shape[];

export function* bags(random: () => number): Generator<Shape, never> {
  while (true) {
    const bag = [...shapes];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    yield* bag;
  }
}

// Rotate around the center of the 3x3 box, or the 4x4 box for the bar.
function orientations(shape: Shape): Point[][] {
  const edge = shape === 'I' ? 3 : 2;
  const states: Point[][] = [[...start[shape]]];
  for (let a = 1; a < 4; a++) {
    states.push(shape === 'O' ? states[0] : states[a - 1].map(([x, y]) => [edge - y, x]));
  }
  return states;
}

const rotations = new Map(shapes.map(shape => [shape, orientations(shape)]));

export function cells(shape: Shape, angle = 0): readonly Point[] {
  return rotations.get(shape)![angle];
}

// SRS offsets for clockwise transitions from each angle, in screen coordinates.
// A reverse transition tries the inverse translations in the same order.
const normalKicks: Point[][] = [
  [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
];
const barKicks: Point[][] = [
  [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
];

export function kicks(shape: Shape, from: number, turn: Turn): readonly Point[] {
  const table = shape === 'I' ? barKicks : normalKicks;
  return turn === 1 ? table[from] : table[(from + 3) % 4].map(([x, y]) => [-x, -y]);
}
