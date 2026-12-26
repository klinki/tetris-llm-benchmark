/**
 * Pure Tetris game logic following the Tetris Guideline:
 * 10x20 playfield with a hidden buffer above, 7-bag randomizer,
 * SRS rotation with wall kicks, ghost piece, hold piece, next queue,
 * 0.5s lock delay with a 15-move reset limit, Guideline scoring
 * (back-to-back difficult clears, combos, T-spins, perfect clears),
 * Marathon-style gravity/levels, and top-out on a blocked spawn
 * or a piece locking completely above the visible field.
 *
 * This module has no DOM/browser dependencies so it can be unit tested
 * headlessly under Node. Coordinates: x = 0..9 left-to-right,
 * y = 0..TOTAL_ROWS-1 top-to-bottom; the visible 20 rows are the last
 * VISIBLE_ROWS rows of the board.
 */

import {
  createBag,
  createRng,
  getPieceCells,
  getWallKicks,
  PIECE_TYPES,
  type PieceType,
} from "./pieces.js";

export const COLS = 10;
export const VISIBLE_ROWS = 20;
export const BUFFER_ROWS = 20;
export const TOTAL_ROWS = VISIBLE_ROWS + BUFFER_ROWS;
/** First row index of the visible field inside the board array. */
export const HIDDEN_ROWS = BUFFER_ROWS;

export const LOCK_DELAY_MS = 500;
export const MAX_MOVE_RESETS = 15;
/** Soft drop falls at 20x the current gravity speed (Tetris Zone rule). */
export const SOFT_DROP_FACTOR = 20;

export type CellValue = PieceType | null;
export type Board = CellValue[][];

export interface ActivePiece {
  type: PieceType;
  /** SRS rotation state 0..3 (0 spawn, 1 clockwise, 2 opposite, 3 counter-clockwise). */
  rotation: number;
  /** Bounding-box origin. */
  x: number;
  y: number;
}

export type TSpinKind = "none" | "mini" | "full";

export interface TetrisOptions {
  /** Deterministic seed for the 7-bag randomizer (useful in tests). */
  seed?: number;
  /** Custom random source returning values in [0, 1). Overrides `seed`. */
  random?: () => number;
}

/**
 * Seconds per row / milliseconds per row for Marathon levels 1..17
 * (Tetris Worlds speed curve). Higher levels keep the fastest speed.
 * Level N+1 is reached every 10 lines.
 */
const GRAVITY_MS_TABLE: readonly number[] = [
  1000, 793, 618, 473, 355, 263, 190, 135, 92, 60, 37, 22, 12, 6, 3, 2, 1,
];

export function gravityMsForLevel(level: number): number {
  const index = Math.min(Math.max(level, 1), GRAVITY_MS_TABLE.length) - 1;
  return GRAVITY_MS_TABLE[index];
}

export function levelForLines(lines: number): number {
  return Math.floor(lines / 10) + 1;
}

/** Base Guideline scores (before the level multiplier and back-to-back). */
const LINE_SCORES: readonly number[] = [0, 100, 300, 500, 800];
const TSPIN_NO_LINE_SCORES: Record<TSpinKind, number> = { none: 0, mini: 100, full: 400 };
const TSPIN_LINE_SCORES: Record<TSpinKind, readonly number[]> = {
  none: LINE_SCORES,
  mini: [100, 200, 400, 400, 400],
  full: [400, 800, 1200, 1600, 1600],
};
const PERFECT_CLEAR_SCORES: readonly number[] = [0, 800, 1200, 1800, 2000];
const PERFECT_CLEAR_B2B_TETRIS = 3200;

function emptyBoard(): Board {
  return Array.from({ length: TOTAL_ROWS }, () =>
    Array<CellValue>(COLS).fill(null),
  );
}

export class TetrisGame {
  board: Board = emptyBoard();
  active: ActivePiece | null = null;
  holdPiece: PieceType | null = null;
  /** Upcoming pieces (front of array is next to spawn). */
  queue: PieceType[] = [];

  score = 0;
  lines = 0;
  level = 1;
  piecesLocked = 0;
  /** -1 when the previous locked piece cleared no lines, otherwise combo length - 1. */
  combo = -1;
  backToBack = false;
  gameOver = false;
  canHold = true;

  /** Milliseconds since the piece became grounded (subject to move resets). */
  lockTimerMs = 0;
  /** Successful grounded moves/rotations that have reset the lock timer. */
  moveResetsUsed = 0;
  /** True when the most recent successful action was a rotation (T-spin rule). */
  lastMoveWasRotate = false;
  /** Index (0-4) of the successful SRS kick test, or -1 for basic/no rotation. */
  lastKickIndex = -1;
  /** Label of the most recent lock's clear, e.g. "Tetris", "T-Spin Single" (for UI/tests). */
  lastClear = "";

  private readonly rng: () => number;
  private dropAccumulatorMs = 0;

  constructor(options: TetrisOptions = {}) {
    this.rng = options.random ?? createRng(options.seed ?? Math.floor(Math.random() * 2 ** 31));
    this.reset();
  }

  /** Start a fresh game. Also used to restart after game over (R key). */
  reset(): void {
    this.board = emptyBoard();
    this.holdPiece = null;
    this.queue = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.piecesLocked = 0;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.canHold = true;
    this.lockTimerMs = 0;
    this.moveResetsUsed = 0;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    this.lastClear = "";
    this.dropAccumulatorMs = 0;
    this.ensureQueue(7);
    this.spawnNext();
  }

  // ---------------------------------------------------------------- queue

  private ensureQueue(minimum: number): void {
    while (this.queue.length < minimum) {
      this.queue.push(...createBag(this.rng));
    }
  }

  /** The next `count` pieces that will spawn after the active one. */
  peekNext(count = 5): PieceType[] {
    this.ensureQueue(count);
    return this.queue.slice(0, count);
  }

  // ------------------------------------------------------------- geometry

  /** True if placing `type` at (x, y) in `rotation` overlaps walls/floor/blocks. */
  collides(type: PieceType, rotation: number, x: number, y: number): boolean {
    for (const [cx, cy] of getPieceCells(type, rotation)) {
      const bx = x + cx;
      const by = y + cy;
      if (bx < 0 || bx >= COLS || by < 0 || by >= TOTAL_ROWS) return true;
      if (this.board[by][bx] !== null) return true;
    }
    return false;
  }

  private collidesActive(dx: number, dy: number): boolean {
    const a = this.active;
    if (!a) return true;
    return this.collides(a.type, a.rotation, a.x + dx, a.y + dy);
  }

  isGrounded(): boolean {
    return this.collidesActive(0, 1);
  }

  /** Absolute board cells occupied by the active piece. */
  activeCells(): readonly (readonly [number, number])[] {
    const a = this.active;
    if (!a) return [];
    return getPieceCells(a.type, a.rotation).map(
      ([cx, cy]) => [a.x + cx, a.y + cy] as const,
    );
  }

  /** Y the active piece would land on if dropped straight down (ghost piece). */
  getGhostY(): number {
    const a = this.active;
    if (!a) return 0;
    let y = a.y;
    while (!this.collides(a.type, a.rotation, a.x, y + 1)) y++;
    return y;
  }

  // -------------------------------------------------------------- spawning

  private spawnYFor(type: PieceType): number {
    // Spawn so the piece's blocks sit in the top rows of the buffer
    // (Guideline rows 21-22); 4x4 pieces carry their blocks one row lower
    // inside their box, so their box starts one row higher.
    return type === "I" || type === "O" ? HIDDEN_ROWS - 3 : HIDDEN_ROWS - 2;
  }

  /** Spawn a specific piece type (used by hold, the queue, and tests). */
  spawnPiece(type: PieceType): boolean {
    const piece: ActivePiece = {
      type,
      rotation: 0,
      x: 3,
      y: this.spawnYFor(type),
    };
    this.active = piece;
    this.lockTimerMs = 0;
    this.moveResetsUsed = 0;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    this.dropAccumulatorMs = 0;
    if (this.collides(type, 0, piece.x, piece.y)) {
      // Block-out: top out on a blocked spawn.
      this.gameOver = true;
      return false;
    }
    return true;
  }

  private spawnNext(): boolean {
    this.ensureQueue(7);
    const next = this.queue.shift() as PieceType;
    return this.spawnPiece(next);
  }

  // -------------------------------------------------------------- movement

  /** Move sideways. Returns true on success. Resets lock delay (move-reset rules). */
  move(direction: -1 | 1): boolean {
    const a = this.active;
    if (!a || this.gameOver) return false;
    if (this.collidesActive(direction, 0)) return false;
    const wasGrounded = this.isGrounded();
    a.x += direction;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    if (wasGrounded && this.isGrounded()) this.applyMoveReset();
    else if (!this.isGrounded()) this.lockTimerMs = 0;
    return true;
  }

  /**
   * Rotate. `direction` 1 = clockwise, -1 = counter-clockwise.
   * Tries the five SRS kick tests in order. Returns true on success.
   */
  rotate(direction: 1 | -1): boolean {
    const a = this.active;
    if (!a || this.gameOver) return false;
    const from = a.rotation;
    const to = (from + direction + 4) % 4;
    if (a.type === "O") {
      // The O tetromino does not kick or change shape when rotating.
      a.rotation = to;
      this.lastMoveWasRotate = false;
      this.lastKickIndex = -1;
      return true;
    }
    const wasGrounded = this.isGrounded();
    const kicks = getWallKicks(a.type, from, to);
    for (let i = 0; i < kicks.length; i++) {
      const [dx, dyUp] = kicks[i];
      const nx = a.x + dx;
      const ny = a.y - dyUp; // kick tables use +y up; board y grows downward
      if (!this.collides(a.type, to, nx, ny)) {
        a.rotation = to;
        a.x = nx;
        a.y = ny;
        this.lastMoveWasRotate = true;
        this.lastKickIndex = i;
        if (wasGrounded && this.isGrounded()) this.applyMoveReset();
        else if (!this.isGrounded()) this.lockTimerMs = 0;
        return true;
      }
    }
    return false;
  }

  private applyMoveReset(): void {
    if (this.moveResetsUsed < MAX_MOVE_RESETS) {
      this.lockTimerMs = 0;
      this.moveResetsUsed++;
    }
  }

  /** Move down one cell for soft drop, scoring 1 point. Returns true if it moved. */
  softDropStep(): boolean {
    const a = this.active;
    if (!a || this.gameOver) return false;
    if (this.collidesActive(0, 1)) return false;
    a.y++;
    this.score += 1;
    this.lastMoveWasRotate = false;
    this.moveResetsUsed = 0;
    this.lockTimerMs = 0;
    return true;
  }

  /** Drop instantly to the ghost position, score 2 points per cell, and lock. */
  hardDrop(): number {
    const a = this.active;
    if (!a || this.gameOver) return 0;
    const ghostY = this.getGhostY();
    const distance = ghostY - a.y;
    a.y = ghostY;
    this.score += distance * 2;
    this.lockPiece();
    return distance;
  }

  /**
   * Hold (swap the active piece with the stored one, or store it and take
   * the next piece). Only one hold per spawned piece. Returns true on success.
   */
  hold(): boolean {
    const a = this.active;
    if (!a || this.gameOver || !this.canHold) return false;
    const current = a.type;
    if (this.holdPiece === null) {
      this.holdPiece = current;
      this.canHold = false;
      this.spawnNext();
    } else {
      const held = this.holdPiece;
      this.holdPiece = current;
      this.canHold = false;
      this.spawnPiece(held);
    }
    return true;
  }

  // ------------------------------------------------------------- time step

  /**
   * Advance gravity (and lock delay) by `dtMs` milliseconds.
   * `softDrop` holds the Down key: gravity runs at SOFT_DROP_FACTOR x
   * speed and awards 1 point per cell travelled.
   */
  update(dtMs: number, options: { softDrop?: boolean } = {}): void {
    const a = this.active;
    if (!a || this.gameOver || dtMs <= 0) return;

    const baseInterval = gravityMsForLevel(this.level);
    const interval = options.softDrop
      ? Math.max(baseInterval / SOFT_DROP_FACTOR, 1)
      : baseInterval;

    this.dropAccumulatorMs += dtMs;
    let guard = 0;
    while (this.dropAccumulatorMs >= interval && guard++ < 64) {
      this.dropAccumulatorMs -= interval;
      if (this.collidesActive(0, 1)) {
        this.dropAccumulatorMs = 0;
        break;
      }
      a.y++;
      this.lastMoveWasRotate = false;
      this.moveResetsUsed = 0;
      this.lockTimerMs = 0;
      if (options.softDrop) this.score += 1;
    }
    if (guard >= 64) this.dropAccumulatorMs = 0;

    if (this.isGrounded()) {
      this.lockTimerMs += dtMs;
      if (this.lockTimerMs >= LOCK_DELAY_MS) this.lockPiece();
    } else {
      this.lockTimerMs = 0;
    }
  }

  // ---------------------------------------------------------------- locking

  /** 3-corner T-spin detection, evaluated on the board before the T locks. */
  private detectTSpin(): TSpinKind {
    const a = this.active;
    if (!a || a.type !== "T" || !this.lastMoveWasRotate) return "none";
    const corners: readonly (readonly [number, number])[] = [
      [0, 0],
      [2, 0],
      [0, 2],
      [2, 2],
    ];
    const occupied = corners.map(([cx, cy]) => {
      const bx = a.x + cx;
      const by = a.y + cy;
      if (bx < 0 || bx >= COLS || by < 0 || by >= TOTAL_ROWS) return true;
      return this.board[by][bx] !== null;
    });
    if (occupied.filter(Boolean).length < 3) return "none";

    // Front corners are on the side the T's stem points towards.
    const frontCorners: Record<number, readonly number[]> = {
      0: [0, 1], // stem up: (0,0) and (2,0)
      1: [1, 3], // stem right: (2,0) and (2,2)
      2: [2, 3], // stem down: (0,2) and (2,2)
      3: [0, 2], // stem left: (0,0) and (0,2)
    };
    const front = frontCorners[a.rotation];
    const bothFrontFilled = front.every((i) => occupied[i]);
    // A fifth-test (floor/well) kick also upgrades a mini to a full T-spin.
    return bothFrontFilled || this.lastKickIndex === 4 ? "full" : "mini";
  }

  private lockPiece(): void {
    const a = this.active;
    if (!a) return;

    const tspin = this.detectTSpin();
    const levelBefore = this.level;
    let allAboveVisible = true;

    for (const [cx, cy] of getPieceCells(a.type, a.rotation)) {
      const bx = a.x + cx;
      const by = a.y + cy;
      if (by >= 0 && by < TOTAL_ROWS && bx >= 0 && bx < COLS) {
        this.board[by][bx] = a.type;
      }
      if (by >= HIDDEN_ROWS) allAboveVisible = false;
    }
    this.piecesLocked++;

    if (allAboveVisible) {
      // Lock-out: the whole piece locked above the visible field.
      this.gameOver = true;
      this.active = null;
      return;
    }

    const clearedRows = this.board.filter((row) => row.every((c) => c !== null));
    const lineCount = clearedRows.length;
    const wasBackToBack = this.backToBack;
    const isDifficult =
      tspin !== "none" && lineCount > 0 ? true : lineCount === 4;

    let points = 0;
    if (tspin !== "none" && lineCount === 0) {
      points = TSPIN_NO_LINE_SCORES[tspin] * levelBefore;
    } else if (lineCount > 0) {
      points = TSPIN_LINE_SCORES[tspin][lineCount] * levelBefore;
      if (isDifficult && wasBackToBack) points = Math.floor(points * 1.5);
    }

    // Combo: 50 x combo count x level for consecutive line-clearing locks.
    if (lineCount > 0) {
      this.combo += 1;
      if (this.combo > 0) points += 50 * this.combo * levelBefore;
    } else {
      this.combo = -1;
    }

    let perfectClear = false;
    if (lineCount > 0) {
      this.board = this.board.filter((row) => row.some((c) => c === null));
      while (this.board.length < TOTAL_ROWS) {
        this.board.unshift(Array<CellValue>(COLS).fill(null));
      }
      this.lines += lineCount;
      this.level = levelForLines(this.lines);

      perfectClear = this.board.every((row) => row.every((c) => c === null));
      if (perfectClear) {
        points +=
          (lineCount === 4 && wasBackToBack
            ? PERFECT_CLEAR_B2B_TETRIS
            : PERFECT_CLEAR_SCORES[lineCount]) * levelBefore;
      }
    }

    // Back-to-back chain: difficult clears build it, ordinary clears break it.
    if (lineCount > 0) this.backToBack = isDifficult;

    this.score += points;
    this.lastClear = describeClear(tspin, lineCount, perfectClear);

    this.canHold = true;
    this.spawnNext();
  }
}

function describeClear(tspin: TSpinKind, lineCount: number, perfectClear: boolean): string {
  const names = ["", "Single", "Double", "Triple", "Tetris"];
  const base =
    tspin === "full"
      ? lineCount
        ? `T-Spin ${names[lineCount]}`
        : "T-Spin (no lines)"
      : tspin === "mini"
        ? lineCount
          ? `Mini T-Spin ${names[lineCount]}`
          : "Mini T-Spin (no lines)"
        : names[lineCount];
  return perfectClear && base ? `${base} — Perfect Clear` : base;
}

export { PIECE_TYPES };
export type { PieceType };
