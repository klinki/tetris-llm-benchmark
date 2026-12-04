/** Playfield geometry and timing constants, all taken from the Tetris Guideline. */

/** Playfield width in cells. */
export const COLS = 10;

/** Full playfield height: the 20 visible rows plus 20 hidden rows above them. */
export const ROWS = 40;

/** Rows at the top of the playfield that lie outside the visible field. */
export const HIDDEN_ROWS = 20;

/** How long a piece may rest on the stack before it locks. */
export const LOCK_DELAY_MS = 500;

/** Moves or rotations that may refresh the lock delay for one piece. */
export const MAX_LOCK_RESETS = 15;

/** Soft drop falls this many times faster than gravity. */
export const SOFT_DROP_FACTOR = 20;

/** Fastest soft drop: one row per display frame. */
export const MIN_SOFT_DROP_MS = 16;

/** Points per row for soft and hard drops. */
export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;

/** Lines that must be cleared to advance one level. */
export const LINES_PER_LEVEL = 10;

/** Gravity stops getting faster at this level. */
export const MAX_GRAVITY_LEVEL = 20;
