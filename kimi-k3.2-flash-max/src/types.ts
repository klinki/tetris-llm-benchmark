export type TetrominoType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

export type CellValue = TetrominoType | null;

export type Rotation = 0 | 1 | 2 | 3;

export interface Point {
  x: number;
  y: number;
}

export interface Piece {
  type: TetrominoType;
  rotation: Rotation;
  x: number;
  y: number;
}

export type TSpinKind = 'none' | 'mini' | 'full';

export interface LockResult {
  linesCleared: number;
  clearedRows: number[];
  tSpin: TSpinKind;
  perfectClear: boolean;
  backToBackApplied: boolean;
  backToBackChain: boolean;
  /** Zero-indexed combo count: 0 on the first consecutive clear, 1 on the second, etc. */
  combo: number;
  linePoints: number;
  comboBonus: number;
  perfectClearBonus: number;
  /** Points from soft/hard drops made while placing this piece. */
  dropPoints: number;
  /** Total score awarded for the piece, including drop points. */
  totalPoints: number;
  label: string;
  lockOut: boolean;
}

export type GameEvent =
  | 'move'
  | 'rotate'
  | 'softdrop'
  | 'harddrop'
  | 'lock'
  | 'lineclear'
  | 'hold'
  | 'spawn'
  | 'gameover'
  | 'pause'
  | 'resume'
  | 'restart';

export interface GameOptions {
  /** Optional seed for a reproducible 7-bag sequence. */
  seed?: number;
  /** Custom random source returning values in [0, 1). */
  random?: () => number;
  /** Starting level (Guideline levels are 1-based). Default: 1. */
  startLevel?: number;
  /** Lock delay in milliseconds. Default: 500. */
  lockDelayMs?: number;
  /** Maximum lock-delay resets per piece. Default: 15. */
  maxLockResets?: number;
  /** Number of upcoming pieces shown. Default: 5. */
  nextQueueSize?: number;
  /** Override gravity interval for testing. Return milliseconds per row. */
  gravityIntervalMs?: (level: number) => number;
}
