export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export const PIECE_TYPES: readonly PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

/** A tetromino placed on the board: bounding-box origin plus SRS rotation state (0-3). */
export interface Piece {
  type: PieceType;
  rotation: number;
  x: number;
  y: number;
}

/** A board cell holds the type of the locked piece, or null when empty. */
export type Cell = PieceType | null;

export type Board = Cell[][];
