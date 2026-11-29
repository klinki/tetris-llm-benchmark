export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export const ALL_PIECE_TYPES: readonly PieceType[] = [
  'I',
  'O',
  'T',
  'S',
  'Z',
  'J',
  'L',
] as const;

/**
 * SRS rotation states:
 * 0 = Spawn (North), 1 = R (East / CW), 2 = 2 (South / 180), 3 = L (West / CCW)
 */
export type Rotation = 0 | 1 | 2 | 3;

export type RotationDirection = 1 | -1;

export type Cell = PieceType | null;

export type Coord = readonly [x: number, y: number];

export type TSpinType = 'none' | 'mini' | 'full';

export type TopOutReason = 'none' | 'block-out' | 'lock-out';

export const BOARD_COLS = 10;
export const VISIBLE_ROWS = 20;
export const BUFFER_ROWS = 20;
export const TOTAL_ROWS = BUFFER_ROWS + VISIBLE_ROWS;

export const SPAWN_X = 3;
export const SPAWN_Y = BUFFER_ROWS - 2;

export const NEXT_QUEUE_SIZE = 5;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const LINES_PER_LEVEL = 10;

export interface ActivePiece {
  type: PieceType;
  x: number;
  y: number;
  rotation: Rotation;
}

export interface ClearEvent {
  lines: number;
  tSpin: TSpinType;
  backToBack: boolean;
  combo: number;
  points: number;
  label: string;
}

export interface GameOptions {
  rng?: () => number;
  startLevel?: number;
}
