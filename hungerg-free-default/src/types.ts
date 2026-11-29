export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type Cell = TetrominoType | null;
export type Board = Cell[][];
export type Rotation = 0 | 1 | 2 | 3;
export type Direction = -1 | 1;
export type GamePhase = 'ready' | 'playing' | 'paused' | 'gameover';

export interface Point {
  x: number;
  y: number;
}

export interface Piece {
  type: TetrominoType;
  rotation: Rotation;
  /** Left edge of the piece's rotation matrix, in board cells. */
  x: number;
  /** Top edge of the piece's rotation matrix, in board cells. */
  y: number;
}

export type SpinType = 'none' | 'mini' | 'full';

export interface ClearResult {
  rows: number[];
  lines: number;
  points: number;
  spin: SpinType;
  backToBack: boolean;
  combo: number;
  perfectClear: boolean;
  levelUp: boolean;
}

export interface GameEvent {
  type: 'lock' | 'clear' | 'hold' | 'levelup' | 'gameover';
  result?: ClearResult;
}

export type GameEventListener = (event: GameEvent) => void;
