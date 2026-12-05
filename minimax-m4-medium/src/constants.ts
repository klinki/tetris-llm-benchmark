/** Playfield width. */
export const COLS = 10;
/** Rows the player can see. */
export const VISIBLE_ROWS = 20;
/** Rows above the visible field where pieces spawn. */
export const HIDDEN_ROWS = 20;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

/** Top-left corner of the bounding box a piece spawns in. */
export const SPAWN_X = 3;
export const SPAWN_Y = HIDDEN_ROWS - 1;

/** Seconds a piece may rest on the stack before it locks. */
export const LOCK_DELAY = 0.5;
/** Moves / rotations that may reset the lock delay for a single row. */
export const MAX_LOCK_MOVES = 15;
/** Seconds the line clear animation takes. */
export const LINE_CLEAR_DELAY = 0.2;
/** How many pieces are shown in the next queue. */
export const NEXT_COUNT = 5;

/** Soft drop is this many times faster than gravity. */
export const SOFT_DROP_FACTOR = 20;
/** Delayed auto shift: delay before a held direction starts repeating. */
export const DAS = 0.15;
/** Auto repeat rate for a held direction, in seconds per step. */
export const ARR = 0.035;
/** Gravity stops getting faster at this level. */
export const MAX_LEVEL = 20;
