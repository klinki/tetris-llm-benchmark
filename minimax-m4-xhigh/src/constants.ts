/**
 * Playfield size. Rows are numbered from the top and grow downward; the first
 * HIDDEN_HEIGHT rows sit above the visible field and hold pieces while they
 * spawn and rotate out of view.
 */
export const BOARD_WIDTH = 10;
export const VISIBLE_HEIGHT = 20;
export const HIDDEN_HEIGHT = 20;
export const BOARD_HEIGHT = VISIBLE_HEIGHT + HIDDEN_HEIGHT;

/** Timing, in milliseconds. */
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_FACTOR = 20;
export const MIN_DROP_INTERVAL_MS = 16;

/** Progression. */
export const LINES_PER_LEVEL = 10;
export const MAX_LEVEL = 20;

/** How many pieces the next queue shows. */
export const NEXT_QUEUE_SIZE = 3;

/** Horizontal auto-shift: delay before a held key repeats, and repeat interval. */
export const DAS_MS = 150;
export const ARR_MS = 33;
