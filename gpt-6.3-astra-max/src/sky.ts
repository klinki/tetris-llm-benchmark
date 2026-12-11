import type { Kind } from './pieces.js';

export const WIDTH = 10;
export const HEIGHT = 20;
export const HIDDEN = 20;
export const STARS = 3;
export type Cell = { kind: Kind; star: boolean } | null;
export const emptyRow = (): Cell[] => Array(WIDTH).fill(null);

// Each sky is a little excavation puzzle. Lowercase gems contain stars.
const skies = [
  [
    'I.........',
    'I.......T.',
    'IS.....TTT',
    'IsSJ..LJJJ',
    'OOSJ..LZzJ',
    'OOJj..LLZZ',
  ], [
    '.........I',
    'OO.......I',
    'OO.......I',
    'JjZ.....SI',
    'JZZ.L..tSS',
    'JZLlL.TTTS',
  ], [
    '....T.....',
    '...TTT..OO',
    '.JJJSS..OO',
    '.J.Ss..LLL',
    '.ZZIIIIlJJ',
    'L.ZzOO..JJ',
  ], [
    'I.......LL',
    'IOO....JJL',
    'IoO....JSL',
    'ITZZ..JJSs',
    'TTTzZ.JJJS',
  ], [
    '.....Z....',
    'J....ZZ..I',
    'JJJ.OOZ..I',
    'SSt.OO.LLI',
    'TSST..LLjI',
    'TT.IiII.JJ',
  ],
];

export function newSky(round: number): Cell[][] {
  const pattern = skies[(round - 1) % skies.length];
  const board = Array.from({ length: HEIGHT + HIDDEN - pattern.length }, emptyRow);
  for (const row of pattern) {
    const gems = Array.from(row, (letter): Cell => {
      if (letter === '.') return null;
      const kind = letter.toUpperCase() as Kind;
      return { kind, star: kind !== letter };
    });
    if (Math.floor((round - 1) / skies.length) % 2) gems.reverse();
    board.push(gems);
  }
  return board;
}
