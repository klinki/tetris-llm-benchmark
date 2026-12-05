/** Playfield width in cells. */
export const COLS = 10;

/** Rows the player can see. */
export const VISIBLE_ROWS = 20;

/**
 * Hidden rows above the visible playfield. The Guideline keeps a small buffer
 * zone so pieces can spawn (and rotate) partly above the top of the screen.
 */
export const BUFFER_ROWS = 4;

/** Total rows in the internal grid; row 0 is the very top. */
export const ROWS = VISIBLE_ROWS + BUFFER_ROWS;

/** Row index where pieces spawn (their bounding box starts here). */
export const SPAWN_ROW = BUFFER_ROWS - 2;

/** Number of pieces shown in the next queue. */
export const NEXT_PREVIEW = 5;

/** Milliseconds a piece may rest on the ground before it locks. */
export const LOCK_DELAY_MS = 500;

/** How often a move/rotate may reset the lock delay before the piece is forced down. */
export const MAX_LOCK_RESETS = 15;

/** Level at which gravity stops getting faster. */
export const MAX_GRAVITY_LEVEL = 20;

/** Interval (ms) between repeated moves while a direction key is held. */
export const DAS_MS = 150;

/** Interval (ms) between moves once delayed auto shift kicks in. */
export const ARR_MS = 33;
