import { PIECE_TYPES } from '../dist/tetrominoes.js';

/** A small deterministic generator, so tests never depend on Math.random. */
export function seededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A generator for a game that deals the given shape first.
 *
 * The bag is shuffled from the end, and only the first swap touches the last
 * slot, which is the piece dealt first. Feeding that swap the index of the
 * wanted shape, and zeros afterwards, pins the opening piece.
 */
export function rngDealingFirst(type) {
  const values = [(PIECE_TYPES.indexOf(type) + 0.5) / PIECE_TYPES.length];
  let call = 0;
  return () => (call < values.length ? values[call++] : 0);
}

/** Settles a shape into every cell of a row, except the given columns. */
export function fillRow(board, row, except = []) {
  const cells = [];
  for (let column = 0; column < 10; column++) {
    if (!except.includes(column)) cells.push([column, row]);
  }
  board.lock(cells, 'O');
}
