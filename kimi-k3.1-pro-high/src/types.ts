export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Rotation = 0 | 1 | 2 | 3;
export type Cell = PieceType | null;
export type Board = Cell[][];

export interface Position {
  x: number;
  y: number;
}

export interface ActivePiece extends Position {
  type: PieceType;
  rotation: Rotation;
}
