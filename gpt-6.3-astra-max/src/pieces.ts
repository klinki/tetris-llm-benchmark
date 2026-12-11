export const KINDS = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'] as const;
export type Kind = typeof KINDS[number];
export type Point = readonly [number, number];
export interface Piece {
  kind: Kind;
  x: number;
  y: number;
  turn: number;
}

const spawn: Record<Kind, Point[]> = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
  O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
};

// Rotate within the piece's own square so turns never round the pivot.
const rotations = {} as Record<Kind, Point[][]>;
for (const kind of KINDS) {
  const turns = [spawn[kind]];
  const edge = kind === 'I' ? 3 : 2;
  for (let i = 1; i < 4; i++) {
    turns.push(kind === 'O' ? spawn.O : turns[i - 1].map(([x, y]) => [edge - y, x]));
  }
  rotations[kind] = turns;
}

export function cells(kind: Kind, turn = 0): readonly Point[] {
  return rotations[kind][turn];
}

// SRS offsets use positive y upward. Reverse turns undo the same offsets
// in the same test order. Only the long bar needs a second set of tests.
const right: Point[] = [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]];
const left: Point[] = [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]];
const barA: Point[] = [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]];
const barB: Point[] = [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]];

function reverse(tests: Point[]): Point[] {
  return tests.map(([x, y]) => [-x, -y]);
}

const normal = [right, reverse(right), left, reverse(left)];
const bar = [barA, barB, reverse(barA), reverse(barB)];
const square: Point[] = [[0, 0]];

export function kicks(kind: Kind, from: number, to: number): Point[] {
  if (kind === 'O') return square;
  const clockwise = kind === 'I' ? bar : normal;
  return to === (from + 1) % 4 ? clockwise[from] : reverse(clockwise[to]);
}

export function shuffledBag(random: () => number): Kind[] {
  const bag = [...KINDS];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}
