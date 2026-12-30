export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Matrix = ReadonlyArray<ReadonlyArray<number>>;

const square = (rows: string): Matrix => rows.trim().split('/').map(row => [...row].map(c => c === 'X' ? 1 : 0));

const initial: Record<PieceType, Matrix> = {
  I: square('..../XXXX/..../....'),
  J: square('X../XXX/...'),
  L: square('..X/XXX/...'),
  O: square('XX/XX'),
  S: square('.XX/XX./...'),
  T: square('.X./XXX/...'),
  Z: square('XX./.XX/...'),
};

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
export const COLORS: Record<PieceType, string> = {
  I: '#31d7e8', J: '#5b7cfa', L: '#ff9e45', O: '#f5d547',
  S: '#5bd66f', T: '#b77bf3', Z: '#fa6478',
};

export const SHAPES = PIECE_TYPES.reduce((result, type) => {
  const states: Matrix[] = [initial[type]];
  for (let i = 1; i < 4; i++) {
    const prev = states[i - 1];
    states.push(Array.from({ length: prev.length }, (_, y) =>
      Array.from({ length: prev.length }, (_, x) => prev[prev.length - 1 - x][y])));
  }
  result[type] = states;
  return result;
}, {} as Record<PieceType, Matrix[]>);

export interface Point { x: number; y: number }
export interface Piece { type: PieceType; rotation: number; x: number; y: number }

export function cells(piece: Piece): Point[] {
  const result: Point[] = [];
  const shape = SHAPES[piece.type][piece.rotation];
  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (shape[y][x]) result.push({ x: piece.x + x, y: piece.y + y });
    }
  }
  return result;
}

export function spawn(type: PieceType): Piece {
  return { type, rotation: 0, x: type === 'O' ? 4 : 3, y: -1 };
}

// Super Rotation System kick offsets, in (x, y) coordinates (positive y is up).
const kicksCommon: Record<`${number}>${number}`, Point[]> = {
  '0>1': [{x:0,y:0},{x:-1,y:0},{x:-1,y:1},{x:0,y:-2},{x:-1,y:-2}],
  '1>0': [{x:0,y:0},{x:1,y:0},{x:1,y:-1},{x:0,y:2},{x:1,y:2}],
  '1>2': [{x:0,y:0},{x:1,y:0},{x:1,y:-1},{x:0,y:2},{x:1,y:2}],
  '2>1': [{x:0,y:0},{x:-1,y:0},{x:-1,y:1},{x:0,y:-2},{x:-1,y:-2}],
  '2>3': [{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:-2},{x:1,y:-2}],
  '3>2': [{x:0,y:0},{x:-1,y:0},{x:-1,y:-1},{x:0,y:2},{x:-1,y:2}],
  '3>0': [{x:0,y:0},{x:-1,y:0},{x:-1,y:-1},{x:0,y:2},{x:-1,y:2}],
  '0>3': [{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:-2},{x:1,y:-2}],
};
const kicksI: Record<`${number}>${number}`, Point[]> = {
  '0>1': [{x:0,y:0},{x:-2,y:0},{x:1,y:0},{x:-2,y:-1},{x:1,y:2}],
  '1>0': [{x:0,y:0},{x:2,y:0},{x:-1,y:0},{x:2,y:1},{x:-1,y:-2}],
  '1>2': [{x:0,y:0},{x:-1,y:0},{x:2,y:0},{x:-1,y:2},{x:2,y:-1}],
  '2>1': [{x:0,y:0},{x:1,y:0},{x:-2,y:0},{x:1,y:-2},{x:-2,y:1}],
  '2>3': [{x:0,y:0},{x:2,y:0},{x:-1,y:0},{x:2,y:1},{x:-1,y:-2}],
  '3>2': [{x:0,y:0},{x:-2,y:0},{x:1,y:0},{x:-2,y:-1},{x:1,y:2}],
  '3>0': [{x:0,y:0},{x:1,y:0},{x:-2,y:0},{x:1,y:-2},{x:-2,y:1}],
  '0>3': [{x:0,y:0},{x:-1,y:0},{x:2,y:0},{x:-1,y:2},{x:2,y:-1}],
};

export function kicks(type: PieceType, from: number, to: number): Point[] {
  if (type === 'O') return [{ x: 0, y: 0 }];
  // SRS tables use positive-up coordinates; the board uses positive-down.
  return (type === 'I' ? kicksI : kicksCommon)[`${from}>${to}`].map(p => ({ x: p.x, y: -p.y }));
}

export function nextRotation(rotation: number, direction: 1 | -1): number {
  return (rotation + direction + 4) % 4;
}
