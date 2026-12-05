/**
 * Shared constants. Sizes and timings follow the Tetris Guideline: a 10 x 40
 * playfield of which the bottom 20 rows are visible.
 */
export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 40;
export const VISIBLE_HEIGHT = 20;
/** Rows above the visible playfield; pieces spawn here and drop into view. */
export const HIDDEN_HEIGHT = BOARD_HEIGHT - VISIBLE_HEIGHT;

/** Pieces spawn in the middle columns, straddling the top visible row. */
export const SPAWN_X = 3;
export const SPAWN_Y = HIDDEN_HEIGHT - 1;

export const NEXT_QUEUE_SIZE = 5;

/** Time a piece may rest on a surface before it locks. */
export const LOCK_DELAY_MS = 500;
/** How often the lock delay may be re-triggered by moving or rotating. */
export const MAX_LOCK_RESETS = 15;
/** Short pause that lets a completed row flash before it disappears. */
export const LINE_CLEAR_DELAY_MS = 250;
/** Safety cap for the gravity loop, so a huge time step cannot spin forever. */
export const MAX_FALL_STEPS_PER_UPDATE = BOARD_HEIGHT;

export const LINES_PER_LEVEL = 10;
export const MAX_LEVEL = 20;
/** Soft drop moves the piece SOFT_DROP_FACTOR times faster than gravity. */
export const SOFT_DROP_FACTOR = 20;
export const MIN_SOFT_DROP_INTERVAL_MS = 20;

export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;

/** Delayed auto shift: how long a direction must be held before it repeats. */
export const DAS_MS = 150;
/** Auto repeat rate: delay between repeated moves while a direction is held. */
export const ARR_MS = 30;
