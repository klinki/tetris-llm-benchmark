export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Rotation = 0 | 1 | 2 | 3;
export type Cell = PieceType | null;
export type Matrix = readonly (readonly number[])[];
export type GameStatus = 'ready' | 'playing' | 'paused' | 'gameover';
export type TSpinType = 'none' | 'mini' | 'full';

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export interface ClearResult {
  lines: number;
  points: number;
  tspin: TSpinType;
  perfectClear: boolean;
  backToBack: boolean;
  combo: number;
  level: number;
}

export type GameEvent =
  | { type: 'start' }
  | { type: 'update' }
  | { type: 'move' }
  | { type: 'rotate'; kicked: boolean }
  | { type: 'hold' }
  | { type: 'drop'; cells: number }
  | { type: 'lock'; piece: PieceType; result: ClearResult | null }
  | { type: 'clear'; result: ClearResult }
  | { type: 'levelup'; level: number }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'gameover'; score: number };
