export const COLS = 10;
export const VISIBLE_ROWS = 20;
/** Hidden rows above the visible field where pieces spawn. */
export const HIDDEN_ROWS = 2;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

/** Bounding boxes are 3 or 4 wide, so x = 3 centers every piece. */
export const SPAWN_X = 3;
export const SPAWN_Y = 0;

export const NEXT_QUEUE_SIZE = 5;

export const LOCK_DELAY = 0.5;
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_FACTOR = 20;

export const LINES_PER_LEVEL = 10;

/** Delayed auto shift: delay before a held left/right key starts repeating. */
export const DAS = 0.17;
/** Auto repeat rate for a held left/right key. */
export const ARR = 0.05;
