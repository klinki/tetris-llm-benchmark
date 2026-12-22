import { Game } from "../dist/game.js";
import { spawnPiece } from "../dist/pieces.js";

/** Fills the bottom of the board from rows drawn top to bottom; "." is an empty cell. */
export function setRows(game, ...rows) {
  rows.reverse().forEach((row, y) => {
    game.board.rows[y] = [...row].map((char) => (char === "." ? null : "J"));
  });
}

/** Replaces the current piece, as if it had just reached the given position. */
export function setPiece(game, type, overrides = {}) {
  game.piece = { ...spawnPiece(type), ...overrides };
  game.startLockDelay();
}

/** A game whose first piece has the given type. */
export function newGame(type = "T") {
  const game = new Game();
  setPiece(game, type, { y: spawnPiece(type).y - 1 });
  return game;
}

/** Advances the game in 60 FPS steps. */
export function run(game, milliseconds) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 10) game.update(10);
}
