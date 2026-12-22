import { ROWS } from '../dist/board.js';
import { Game } from '../dist/game.js';

/** A game that deals the given pieces over and over. */
export function newGame(...types) {
  return new Game(() => {
    let dealt = 0;
    return {
      next: () => types[dealt++ % types.length],
      peek: (count) => Array.from({ length: count }, (_, i) => types[(dealt + i) % types.length]),
    };
  });
}

/** Fills the bottom of the board from a picture, one string per row, '#' = block. */
export function fill(board, ...picture) {
  picture.forEach((row, i) => {
    [...row].forEach((mark, x) => {
      if (mark === '#') board.set(x, ROWS - picture.length + i, 'I');
    });
  });
}
