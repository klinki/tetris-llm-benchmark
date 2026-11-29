export const COLS = 10;
export const VISIBLE_ROWS = 20;
export const BUFFER_ROWS = 20;
export const TOTAL_ROWS = VISIBLE_ROWS + BUFFER_ROWS;
export const SKYLINE_PEEK_ROWS = 2;

export const SPAWN_X = 3;
export const SPAWN_Y = BUFFER_ROWS - 2;

export const NEXT_QUEUE_SIZE = 5;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const LINES_PER_LEVEL = 10;

export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
export type Cell = PieceType | null;
export type RotationState = 0 | 1 | 2 | 3;
export type RotationDirection = 1 | -1;
export type Coord = readonly [number, number];
export type TSpinType = 'none' | 'mini' | 'full';

export interface ActivePiece {
  type: PieceType;
  x: number;
  y: number;
  rotation: RotationState;
}

export interface ClearEvent {
  lines: number;
  tSpin: TSpinType;
  backToBack: boolean;
  combo: number;
  perfectClear: boolean;
  points: number;
  label: string;
}

export interface GameOptions {
  rng?: () => number;
  startLevel?: number;
}
