import { COLS } from "../dist/constants.js";
import { Game } from "../dist/game.js";
import { PIECE_TYPES } from "../dist/pieces.js";

/** Deterministic random source (mulberry32), so no test depends on luck. */
export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newGame = () => new Game(seeded(1));

/** The value a locked piece of this type leaves in the board. */
export const valueOf = (type) => PIECE_TYPES.indexOf(type) + 1;

/** Puts a chosen piece in the field, which a random bag cannot be asked for. */
export function setPiece(game, type, rotation, row, col) {
  game.active = { type, rotation, row, col };
}

/** Fills a whole row except for the listed columns. */
export function fillRow(board, row, { except = [] } = {}) {
  for (let col = 0; col < COLS; col++) {
    if (!except.includes(col)) board.place([[0, col]], row, 0, 1);
  }
}
