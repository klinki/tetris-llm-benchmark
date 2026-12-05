import { BOARD_WIDTH, HIDDEN_HEIGHT } from './constants.js';
import { cellsOf, sizeOf, type Cell, type PieceType, type Rotation } from './tetrominoes.js';

/** A falling piece: its shape, rotation, and the top-left corner of its bounding box. */
export interface Piece {
  readonly type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

/**
 * Creates a piece in its spawn position: centred, in its spawn orientation,
 * at the top of the visible field. Every shape fills the top two rows of its
 * bounding box there, except I, which fills only the second one.
 */
export function spawnPiece(type: PieceType): Piece {
  return {
    type,
    rotation: 0,
    x: Math.floor((BOARD_WIDTH - sizeOf(type)) / 2),
    y: HIDDEN_HEIGHT - (type === 'I' ? 1 : 0),
  };
}

/** The cells a piece occupies on the playfield. */
export function pieceCells(piece: Piece): Cell[] {
  return cellsOf(piece.type, piece.rotation).map(([x, y]) => [piece.x + x, piece.y + y] as const);
}
