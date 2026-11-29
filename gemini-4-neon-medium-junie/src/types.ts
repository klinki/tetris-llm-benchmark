export type PieceType = "I" | "J" | "L" | "O" | "S" | "T" | "Z";

export type Rotation = 0 | 1 | 2 | 3;

export type RotationDirection = 1 | -1;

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

export type TSpinKind = "none" | "mini" | "full";

export interface ClearEvent {
  id: number;
  lines: number;
  tSpin: TSpinKind;
  backToBack: boolean;
  combo: number;
  points: number;
  label: string;
}

export interface GameSnapshot {
  board: ReadonlyArray<ReadonlyArray<Cell>>;
  active: Readonly<ActivePiece> | null;
  ghostY: number | null;
  hold: PieceType | null;
  holdLocked: boolean;
  next: ReadonlyArray<PieceType>;
  score: number;
  lines: number;
  level: number;
  combo: number;
  backToBack: boolean;
  gameOver: boolean;
  paused: boolean;
  lastClear: ClearEvent | null;
}
