export const COLS = 10;
export const ROWS = 20;
export const HIDDEN_ROWS = 4;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;

export type PieceType = "I" | "J" | "L" | "O" | "S" | "T" | "Z";
export type Rotation = 0 | 1 | 2 | 3;
export type Cell = PieceType | null;
export type Board = Cell[][];
export type GameStatus = "ready" | "playing" | "paused" | "over";
export type ClearKind = "none" | "single" | "double" | "triple" | "tetris" | "tspin" | "tspin-mini" | "tspin-single" | "tspin-double" | "tspin-triple";

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export interface LineClear {
  lines: number;
  kind: ClearKind;
  points: number;
  combo: number;
  backToBack: boolean;
  perfectClear: boolean;
}

export interface GameSnapshot {
  board: Board;
  active: ActivePiece | null;
  next: PieceType[];
  hold: PieceType | null;
  canHold: boolean;
  score: number;
  lines: number;
  level: number;
  combo: number;
  backToBack: boolean;
  status: GameStatus;
  lastClear: LineClear | null;
}

export type RandomSource = () => number;
