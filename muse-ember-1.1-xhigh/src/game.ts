/**
 * Headless Tetris game logic following the Tetris Guideline:
 * 7-bag randomizer, SRS rotation with wall kicks, ghost piece,
 * hold piece, next queue, lock delay (with move reset), Guideline
 * scoring and gravity, T-spins, back-to-back bonus, combos and
 * perfect clears, and top-out on a blocked spawn.
 *
 * This module has no DOM/browser dependencies so it can be unit
 * tested under Node. Board coordinates: x grows right, y grows down.
 * Rows [0, HIDDEN_ROWS) are a buffer above the visible field.
 */

import { getCells, getKicks, getMatrix, PIECE_TYPES, type PieceType } from "./tetromino.js";

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;
/** Buffer rows above the visible field where pieces spawn. */
export const HIDDEN_ROWS = 4;
export const TOTAL_ROWS = BOARD_HEIGHT + HIDDEN_ROWS;

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const LINES_PER_LEVEL = 10;

export type Cell = PieceType | null;
export type Board = Cell[][];

export interface ActivePiece {
  type: PieceType;
  rotation: number; // 0..3, clockwise from spawn
  x: number;
  y: number;
}

export interface ClearInfo {
  lines: number;
  tspin: boolean;
  tetris: boolean;
  backToBack: boolean;
  combo: number; // -1 = no combo chain in progress
  perfectClear: boolean;
  points: number; // points awarded for this lock's clear (excluding drop points)
}

export interface GameOptions {
  /** Random source returning values in [0, 1). Defaults to Math.random. */
  random?: () => number;
  /** Seed for a built-in deterministic PRNG (used when `random` is absent). */
  seed?: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyBoard(): Board {
  return Array.from({ length: TOTAL_ROWS }, () => Array<Cell>(BOARD_WIDTH).fill(null));
}

/** Guideline gravity: seconds per row fallen at a given level. */
export function gravitySecondsPerRow(level: number): number {
  if (level <= 1) return 1;
  const base = Math.max(0.01, 0.8 - (level - 1) * 0.007);
  return Math.pow(base, level - 1);
}

export class TetrisGame {
  board: Board = emptyBoard();
  active: ActivePiece | null = null;
  queue: PieceType[] = [];
  holdPiece: PieceType | null = null;
  canHold = true;

  score = 0;
  lines = 0;
  level = 1;
  piecesPlaced = 0;
  combo = -1;
  backToBack = false;
  gameOver = false;
  softDropping = false;
  lastClear: ClearInfo | null = null;

  /** Milliseconds the current piece has spent grounded without moving. */
  lockTimer = 0;
  lockResets = 0;

  private readonly random: () => number;
  private dropAccumulator = 0;
  private lastMoveWasRotate = false;
  private lastKickIndex = -1;

  constructor(options: GameOptions = {}) {
    this.random = options.random ?? (options.seed !== undefined ? mulberry32(options.seed) : Math.random);
    this.reset();
  }

  // ---------------------------------------------------------------- reset

  reset(): void {
    this.board = emptyBoard();
    this.queue = [];
    this.holdPiece = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.piecesPlaced = 0;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.softDropping = false;
    this.lastClear = null;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.dropAccumulator = 0;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    this.fillQueue();
    this.spawnFromQueue();
  }

  // ------------------------------------------------------------- randomizer

  /** One shuffled bag of all seven pieces (7-bag randomizer). */
  private nextBag(): PieceType[] {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }

  private fillQueue(): void {
    while (this.queue.length < 14) {
      this.queue.push(...this.nextBag());
    }
  }

  // -------------------------------------------------------------- collision

  collides(type: PieceType, rotation: number, x: number, y: number): boolean {
    for (const [cx, cy] of getCells(type, rotation)) {
      const bx = x + cx;
      const by = y + cy;
      if (bx < 0 || bx >= BOARD_WIDTH || by >= TOTAL_ROWS) return true;
      if (by >= 0 && this.board[by][bx] !== null) return true;
    }
    return false;
  }

  isGrounded(): boolean {
    if (!this.active) return false;
    const { type, rotation, x, y } = this.active;
    return this.collides(type, rotation, x, y + 1);
  }

  getGhostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (!this.collides(this.active.type, this.active.rotation, this.active.x, y + 1)) {
      y++;
    }
    return y;
  }

  // ----------------------------------------------------------------- spawn

  private spawnPosition(type: PieceType): { x: number; y: number } {
    // Guideline spawn: centred horizontally, just above the visible field.
    const x = type === "O" ? 4 : type === "I" ? 3 : 3;
    return { x, y: HIDDEN_ROWS - 2 };
  }

  private spawnPiece(type: PieceType): void {
    const { x, y } = this.spawnPosition(type);
    this.active = { type, rotation: 0, x, y };
    this.lockTimer = 0;
    this.lockResets = 0;
    this.dropAccumulator = 0;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    // Top-out on a blocked spawn.
    if (this.collides(type, 0, x, y)) {
      this.gameOver = true;
    }
  }

  private spawnFromQueue(): void {
    this.fillQueue();
    const type = this.queue.shift() as PieceType;
    this.fillQueue();
    this.spawnPiece(type);
  }

  // ------------------------------------------------------------- hold / next

  /** Next pieces (peeked from the queue, does not consume them). */
  getNext(count = 5): PieceType[] {
    this.fillQueue();
    return this.queue.slice(0, count);
  }

  hold(): boolean {
    if (this.gameOver || !this.active || !this.canHold) return false;
    const current = this.active.type;
    if (this.holdPiece === null) {
      this.holdPiece = current;
      this.canHold = false;
      this.spawnFromQueue();
    } else {
      const held = this.holdPiece;
      this.holdPiece = current;
      this.canHold = false;
      this.spawnPiece(held);
    }
    return true;
  }

  // -------------------------------------------------------------- movement

  move(dx: number): boolean {
    if (this.gameOver || !this.active) return false;
    const { type, rotation, x, y } = this.active;
    if (this.collides(type, rotation, x + dx, y)) return false;
    this.active.x += dx;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    this.resetLockDelayIfGrounded();
    return true;
  }

  /** direction: 1 = clockwise, -1 = counter-clockwise (SRS). */
  rotate(direction: 1 | -1): boolean {
    if (this.gameOver || !this.active) return false;
    const piece = this.active;
    if (piece.type === "O") return false;
    const from = piece.rotation;
    const to = (((from + direction) % 4) + 4) % 4;
    const kicks = getKicks(piece.type, from, to);
    for (let i = 0; i < kicks.length; i++) {
      const [kickX, kickYSrs] = kicks[i];
      // Convert SRS y-up kicks to board y-down coordinates.
      const nx = piece.x + kickX;
      const ny = piece.y - kickYSrs;
      if (!this.collides(piece.type, to, nx, ny)) {
        piece.x = nx;
        piece.y = ny;
        piece.rotation = to;
        this.lastMoveWasRotate = true;
        this.lastKickIndex = i;
        this.resetLockDelayIfGrounded();
        return true;
      }
    }
    return false;
  }

  private resetLockDelayIfGrounded(): void {
    if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockResets++;
      this.lockTimer = 0;
    }
  }

  /** One downward step (gravity or soft drop). False if blocked by ground. */
  moveDown(): boolean {
    if (this.gameOver || !this.active) return false;
    const { type, rotation, x, y } = this.active;
    if (this.collides(type, rotation, x, y + 1)) return false;
    this.active.y++;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    this.lockTimer = 0;
    this.lockResets = 0;
    if (this.softDropping) this.score += 1;
    return true;
  }

  setSoftDrop(on: boolean): void {
    if (on !== this.softDropping) {
      this.softDropping = on;
      this.dropAccumulator = 0;
    }
  }

  /** Drop the piece straight to the ghost position and lock it. */
  hardDrop(): number {
    if (this.gameOver || !this.active) return 0;
    const ghostY = this.getGhostY();
    const distance = ghostY - this.active.y;
    this.active.y = ghostY;
    this.score += distance * 2;
    this.lockPiece();
    return distance;
  }

  // ---------------------------------------------------------------- update

  gravityMs(): number {
    return Math.max(10, gravitySecondsPerRow(this.level) * 1000);
  }

  private stepIntervalMs(): number {
    const gravity = this.gravityMs();
    return this.softDropping ? gravity / 20 : gravity;
  }

  update(dtMs: number): void {
    if (this.gameOver || !this.active || dtMs <= 0) return;

    const interval = this.stepIntervalMs();
    this.dropAccumulator += dtMs;
    while (this.dropAccumulator >= interval) {
      this.dropAccumulator -= interval;
      if (!this.moveDown()) {
        this.dropAccumulator = 0;
        break;
      }
      if (this.gameOver || !this.active) return;
    }

    if (this.isGrounded()) {
      this.lockTimer += dtMs;
      if (this.lockTimer >= LOCK_DELAY_MS) {
        this.lockPiece();
      }
    } else {
      this.lockTimer = 0;
    }
  }

  // --------------------------------------------------------------- locking

  private isTSpin(piece: ActivePiece): boolean {
    if (piece.type !== "T" || !this.lastMoveWasRotate) return false;
    // Guideline 3-corner rule on the T's 3x3 bounding box.
    const corners: Array<[number, number]> = [
      [piece.x, piece.y],
      [piece.x + 2, piece.y],
      [piece.x, piece.y + 2],
      [piece.x + 2, piece.y + 2],
    ];
    let filled = 0;
    for (const [cx, cy] of corners) {
      if (cx < 0 || cx >= BOARD_WIDTH || cy >= TOTAL_ROWS) {
        filled++;
      } else if (cy >= 0 && this.board[cy][cx] !== null) {
        filled++;
      }
    }
    return filled >= 3;
  }

  private lockPiece(): void {
    const piece = this.active;
    if (!piece) return;

    const tspin = this.isTSpin(piece);
    let lockedAboveVisible = false;

    for (const [cx, cy] of getCells(piece.type, piece.rotation)) {
      const bx = piece.x + cx;
      const by = piece.y + cy;
      if (by < HIDDEN_ROWS) lockedAboveVisible = true;
      if (by >= 0 && by < TOTAL_ROWS && bx >= 0 && bx < BOARD_WIDTH) {
        this.board[by][bx] = piece.type;
      }
    }
    this.piecesPlaced++;

    // Line clears.
    const keptRows = this.board.filter((row) => row.some((cell) => cell === null));
    const cleared = TOTAL_ROWS - keptRows.length;
    if (cleared > 0) {
      for (let i = 0; i < cleared; i++) {
        keptRows.unshift(Array<Cell>(BOARD_WIDTH).fill(null));
      }
      this.board = keptRows;
    }

    const perfectClear =
      cleared > 0 && this.board.every((row) => row.every((cell) => cell === null));

    const b2bBonusApplied = this.backToBack && cleared > 0 && (tspin || cleared === 4);
    const points = this.scoreClear(cleared, tspin, perfectClear);
    this.lastClear = {
      lines: cleared,
      tspin,
      tetris: cleared === 4,
      backToBack: b2bBonusApplied,
      combo: this.combo,
      perfectClear,
      points,
    };

    this.lines += cleared;
    this.level = Math.floor(this.lines / LINES_PER_LEVEL) + 1;
    this.canHold = true;
    this.active = null;

    // Top-out: a piece locked entirely (or partly) above the visible
    // field, or a blocked spawn, ends the game.
    if (lockedAboveVisible) {
      this.gameOver = true;
      return;
    }
    this.spawnFromQueue();
  }

  /** Guideline scoring for a clear; updates combo / back-to-back state. */
  private scoreClear(cleared: number, tspin: boolean, perfectClear: boolean): number {
    const level = this.level;
    let base = 0;
    let difficult = false;

    if (tspin) {
      base = cleared === 0 ? 400 : [800, 1200, 1600][cleared - 1];
      difficult = cleared > 0;
    } else {
      base = [0, 100, 300, 500, 800][cleared];
      difficult = cleared === 4;
    }

    let points = base * level;
    if (cleared > 0) {
      if (difficult && this.backToBack) {
        points = Math.floor(points * 1.5);
      }
      // Update the back-to-back chain.
      if (difficult) {
        this.backToBack = true;
      } else {
        this.backToBack = false;
      }
      // Combo chain.
      this.combo++;
      if (this.combo > 0) {
        points += 50 * this.combo * level;
      }
    } else {
      this.combo = -1;
    }

    if (perfectClear) {
      const pcBase = [0, 800, 1200, 1800, 2000][cleared];
      points += pcBase * level;
    }

    this.score += points;
    return points;
  }

  /** Rotation matrix of the active piece (convenience for renderers/tests). */
  activeMatrix(): ReturnType<typeof getMatrix> | null {
    return this.active ? getMatrix(this.active.type, this.active.rotation) : null;
  }
}
