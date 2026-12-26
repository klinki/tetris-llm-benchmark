// Headless Tetris game logic following the Tetris Guideline:
// 7-bag randomizer, SRS rotation with wall kicks, ghost piece, hold piece,
// next queue, lock delay with move-reset, Guideline scoring and gravity,
// and top-out when a piece cannot spawn.

import { getCells, getWallKicks, type PieceType } from './pieces.js';
import { BagRandomizer } from './randomizer.js';

export const BOARD_WIDTH = 10;
export const VISIBLE_HEIGHT = 20;
/** Total rows including the hidden buffer above the visible field. */
export const BOARD_HEIGHT = 24;
export const HIDDEN_ROWS = BOARD_HEIGHT - VISIBLE_HEIGHT;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SPAWN_X = 3;

export type CellValue = PieceType | null;
export type Grid = CellValue[][];

export interface ActivePiece {
  type: PieceType;
  x: number;
  y: number;
  rotation: number;
}

export interface LockInfo {
  linesCleared: number;
  tSpin: boolean;
  perfectClear: boolean;
  points: number;
  label: string;
}

const LINE_POINTS = [0, 100, 300, 500, 800];
const TSPIN_POINTS = [400, 800, 1200, 1600];
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];

/**
 * Guideline gravity curve: seconds per row fallen at a given level.
 * `(0.8 - (level-1)*0.007)^(level-1)`, capped at level 20.
 */
export function getGravityIntervalMs(level: number): number {
  const effective = Math.min(Math.max(level, 1), 20);
  const seconds = Math.pow(0.8 - (effective - 1) * 0.007, effective - 1);
  return Math.max(seconds * 1000, 1000 / 60);
}

function emptyRow(): CellValue[] {
  return new Array<CellValue>(BOARD_WIDTH).fill(null);
}

export class Game {
  /** Settled cells, BOARD_HEIGHT rows x BOARD_WIDTH columns, row 0 at the top. */
  board: Grid = [];
  active: ActivePiece | null = null;
  /** Upcoming pieces (the active piece is not included). */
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
  timeMs = 0;
  lastLockInfo: LockInfo | null = null;

  private readonly randomizer: BagRandomizer;
  private fallAccumulatorMs = 0;
  private lockTimerMs = 0;
  private lockResets = 0;
  private lastMoveWasRotation = false;

  constructor(rng: () => number = Math.random) {
    this.randomizer = new BagRandomizer(rng);
    this.reset();
  }

  reset(): void {
    this.board = Array.from({ length: BOARD_HEIGHT }, emptyRow);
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
    this.timeMs = 0;
    this.lastLockInfo = null;
    this.fallAccumulatorMs = 0;
    this.lockTimerMs = 0;
    this.lockResets = 0;
    this.lastMoveWasRotation = false;
    this.ensureQueue();
    this.spawnNext();
  }

  get gravityIntervalMs(): number {
    return getGravityIntervalMs(this.level);
  }

  getNextPieces(count = 5): PieceType[] {
    this.ensureQueue(count);
    return this.queue.slice(0, count);
  }

  /** True if placing `type` at (x, y) in `rotation` overlaps walls, floor, or settled cells. */
  collides(type: PieceType, x: number, y: number, rotation: number): boolean {
    for (const [cx, cy] of getCells(type, rotation)) {
      const bx = x + cx;
      const by = y + cy;
      if (bx < 0 || bx >= BOARD_WIDTH || by >= BOARD_HEIGHT) return true;
      if (by >= 0 && this.board[by][bx] !== null) return true;
    }
    return false;
  }

  isGrounded(): boolean {
    if (!this.active) return false;
    const { type, x, y, rotation } = this.active;
    return this.collides(type, x, y + 1, rotation);
  }

  getGhostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (!this.collides(this.active.type, this.active.x, y + 1, this.active.rotation)) {
      y++;
    }
    return y;
  }

  move(dx: number): boolean {
    if (!this.active || this.gameOver) return false;
    const { type, x, y, rotation } = this.active;
    if (this.collides(type, x + dx, y, rotation)) return false;
    this.active.x += dx;
    this.afterSuccessfulMoveOrRotate(false);
    return true;
  }

  /** Rotate clockwise (dir = 1) or counter-clockwise (dir = -1) with SRS wall kicks. */
  rotate(dir: 1 | -1): boolean {
    if (!this.active || this.gameOver) return false;
    const { type, x, y, rotation } = this.active;
    const to = (rotation + dir + 4) % 4;
    for (const [kx, ky] of getWallKicks(type, rotation, to)) {
      if (!this.collides(type, x + kx, y + ky, to)) {
        this.active.x = x + kx;
        this.active.y = y + ky;
        this.active.rotation = to;
        this.afterSuccessfulMoveOrRotate(true);
        return true;
      }
    }
    return false;
  }

  hold(): boolean {
    if (!this.active || this.gameOver || !this.canHold) return false;
    const current = this.active.type;
    this.canHold = false;
    if (this.holdPiece === null) {
      this.holdPiece = current;
      this.spawnNext();
    } else {
      const held = this.holdPiece;
      this.holdPiece = current;
      this.spawnSpecific(held);
    }
    return true;
  }

  hardDrop(): number {
    if (!this.active || this.gameOver) return 0;
    const distance = this.getGhostY() - this.active.y;
    this.active.y += distance;
    this.score += distance * 2;
    this.lockPiece();
    return distance;
  }

  /**
   * Advance gravity (and lock delay) by dtMs. With softDrop, the piece falls
   * 20x faster and scores 1 point per cell descended.
   */
  update(dtMs: number, options: { softDrop?: boolean } = {}): void {
    if (!this.active || this.gameOver || dtMs <= 0) return;
    this.timeMs += dtMs;

    if (this.isGrounded()) {
      this.lockTimerMs += dtMs;
      if (this.lockTimerMs >= LOCK_DELAY_MS) this.lockPiece();
      return;
    }

    const baseInterval = this.gravityIntervalMs;
    const interval = options.softDrop ? Math.max(baseInterval / 20, 1) : baseInterval;
    this.fallAccumulatorMs += dtMs;
    let steps = 0;
    while (this.fallAccumulatorMs >= interval && this.active && !this.gameOver) {
      this.fallAccumulatorMs -= interval;
      const { type, x, y, rotation } = this.active;
      if (this.collides(type, x, y + 1, rotation)) {
        this.fallAccumulatorMs = 0;
        break;
      }
      this.active.y++;
      if (options.softDrop) this.score += 1;
      this.lastMoveWasRotation = false;
      this.lockTimerMs = 0;
      this.lockResets = 0;
      if (++steps > BOARD_HEIGHT) break;
    }
  }

  spawnNext(): void {
    this.ensureQueue();
    const type = this.queue.shift() as PieceType;
    this.ensureQueue();
    this.spawnSpecific(type);
  }

  private ensureQueue(minLength = 7): void {
    while (this.queue.length < minLength) this.queue.push(this.randomizer.next());
  }

  private spawnSpecific(type: PieceType): void {
    const cells = getCells(type, 0);
    const lowestOffset = Math.max(...cells.map(([, cy]) => cy));
    // Lowest occupied cell starts on the top visible row; if blocked, try
    // shifting up (Guideline spawn behaviour) before declaring top-out.
    const baseY = HIDDEN_ROWS - lowestOffset;
    let placed = false;
    for (let lift = 0; lift <= 2 && !placed; lift++) {
      const y = baseY - lift;
      if (!this.collides(type, SPAWN_X, y, 0)) {
        this.active = { type, x: SPAWN_X, y, rotation: 0 };
        placed = true;
      }
    }
    if (!placed) {
      this.active = { type, x: SPAWN_X, y: baseY, rotation: 0 };
      this.gameOver = true;
    }
    this.fallAccumulatorMs = 0;
    this.lockTimerMs = 0;
    this.lockResets = 0;
    this.lastMoveWasRotation = false;
  }

  private afterSuccessfulMoveOrRotate(wasRotation: boolean): void {
    this.lastMoveWasRotation = wasRotation;
    if (this.isGrounded()) {
      // Move reset: staying grounded refreshes the lock delay, up to a cap.
      if (this.lockResets < MAX_LOCK_RESETS) {
        this.lockTimerMs = 0;
        this.lockResets++;
      }
    } else {
      this.lockTimerMs = 0;
      this.lockResets = 0;
    }
  }

  private isTSpin(): boolean {
    const piece = this.active;
    if (!piece || piece.type !== 'T' || !this.lastMoveWasRotation) return false;
    // 3-corner rule on the T's 3x3 bounding box.
    const corners: [number, number][] = [
      [piece.x, piece.y],
      [piece.x + 2, piece.y],
      [piece.x, piece.y + 2],
      [piece.x + 2, piece.y + 2],
    ];
    let filled = 0;
    for (const [cx, cy] of corners) {
      if (cx < 0 || cx >= BOARD_WIDTH || cy >= BOARD_HEIGHT) filled++;
      else if (cy >= 0 && this.board[cy][cx] !== null) filled++;
      else if (cy < 0) filled++;
    }
    return filled >= 3;
  }

  private lockPiece(): void {
    const piece = this.active;
    if (!piece) return;
    const cells = getCells(piece.type, piece.rotation).map(([cx, cy]) => [
      piece.x + cx,
      piece.y + cy,
    ] as [number, number]);

    let allHidden = true;
    for (const [bx, by] of cells) {
      if (by >= HIDDEN_ROWS) allHidden = false;
      if (by >= 0) this.board[by][bx] = piece.type;
    }
    this.piecesPlaced++;

    if (allHidden) {
      // Lock out: the piece locked entirely above the visible field.
      this.gameOver = true;
      this.active = null;
      return;
    }

    const tSpin = this.isTSpin();
    const linesCleared = this.clearLines();
    const perfectClear =
      linesCleared > 0 && this.board.every((row) => row.every((cell) => cell === null));

    const points = this.scoreLock(linesCleared, tSpin, perfectClear);
    this.lastLockInfo = {
      linesCleared,
      tSpin,
      perfectClear,
      points,
      label: lockLabel(linesCleared, tSpin, perfectClear),
    };

    this.lines += linesCleared;
    this.level = Math.floor(this.lines / 10) + 1;

    this.active = null;
    this.canHold = true;
    this.spawnNext();
  }

  private scoreLock(linesCleared: number, tSpin: boolean, perfectClear: boolean): number {
    const level = this.level;
    let base: number;
    let difficult = false;

    if (tSpin) {
      base = TSPIN_POINTS[linesCleared] * level;
      difficult = linesCleared > 0;
    } else {
      base = LINE_POINTS[linesCleared] * level;
      difficult = linesCleared === 4;
    }

    if (difficult) {
      if (this.backToBack) base = Math.round(base * 1.5);
      this.backToBack = true;
    } else if (linesCleared > 0) {
      this.backToBack = false;
    }

    if (linesCleared > 0) {
      this.combo++;
      if (this.combo > 0) base += 50 * this.combo * level;
    } else {
      this.combo = -1;
    }

    if (perfectClear) base += PERFECT_CLEAR_POINTS[linesCleared] * level;

    this.score += base;
    return base;
  }

  private clearLines(): number {
    let cleared = 0;
    for (let y = this.board.length - 1; y >= 0; y--) {
      if (this.board[y].every((cell) => cell !== null)) {
        this.board.splice(y, 1);
        this.board.unshift(emptyRow());
        cleared++;
        y++; // re-examine the row that shifted into this slot
      }
    }
    return cleared;
  }
}

function lockLabel(linesCleared: number, tSpin: boolean, perfectClear: boolean): string {
  const parts: string[] = [];
  if (tSpin) parts.push(linesCleared === 0 ? 'T-SPIN' : `T-SPIN ${['', 'SINGLE', 'DOUBLE', 'TRIPLE'][linesCleared]}`);
  else if (linesCleared === 4) parts.push('TETRIS');
  else if (linesCleared > 0) parts.push(['', 'SINGLE', 'DOUBLE', 'TRIPLE'][linesCleared]);
  if (perfectClear && linesCleared > 0) {
    parts.push(`PERFECT CLEAR ${['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'][linesCleared]}`);
  }
  return parts.join(' + ');
}
