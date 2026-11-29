export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type Rotation = 0 | 1 | 2 | 3;

export type Cell = PieceType | null;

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

export interface GameConfig {
  /** Optional deterministic RNG returning [0, 1) for testing. */
  rng?: () => number;
}

export interface GameSnapshot {
  board: ReadonlyArray<ReadonlyArray<Cell>>;
  active: ActivePiece | null;
  ghostY: number | null;
  hold: PieceType | null;
  canHold: boolean;
  next: readonly PieceType[];
  score: number;
  level: number;
  lines: number;
  combo: number;
  backToBack: boolean;
  gameOver: boolean;
  lastAction: string;
}
