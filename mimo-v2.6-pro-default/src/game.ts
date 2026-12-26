// Game rules: gravity, lock delay, SRS rotation, hold, scoring and top-out.

import {
  HIDDEN_ROWS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_COUNT,
  SOFT_DROP_INTERVAL_MS,
  SPAWN_X,
  SPAWN_Y,
  gravityIntervalMs,
} from './constants.js';
import {
  CellCoord,
  PieceType,
  Rotation,
  SevenBag,
  cellsOf,
  kicksFor,
} from './pieces.js';
import {
  Grid,
  TSpin,
  clearRows,
  collides,
  createGrid,
  detectTSpin,
  fullRows,
  merge,
} from './board.js';

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export interface ClearResult {
  score: number;
  difficult: boolean;
}

function baseClearScore(lines: number, tspin: TSpin): number {
  if (tspin === 'full') return [400, 800, 1200, 1600][lines] ?? 0;
  if (tspin === 'mini') return [100, 200, 400][lines] ?? 0;
  return [0, 100, 300, 500, 800][lines] ?? 0;
}

/**
 * Guideline scoring for a line clear, scaled by level, with back-to-back
 * bonus for difficult clears (tetrises and T-spins) and combo bonus.
 * `combo` is the number of consecutive clearing drops before this one.
 */
export function clearScore(
  lines: number,
  tspin: TSpin,
  level: number,
  backToBack: boolean,
  combo: number,
): ClearResult {
  const base = baseClearScore(lines, tspin);
  if (base === 0 || lines === 0) return { score: 0, difficult: false };
  const difficult = lines === 4 || tspin !== 'none';
  let score = base * level;
  if (difficult && backToBack) score = Math.floor(score * 1.5);
  if (combo > 0) score += 50 * combo * level;
  return { score, difficult };
}

export class TetrisGame {
  grid: Grid = createGrid();
  current: ActivePiece;
  hold: PieceType | null = null;
  holdUsed = false;
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;
  softDropping = false;
  lastActionWasRotation = false;
  lastTSpin: TSpin = 'none';

  private queue: PieceType[] = [];
  private bag = new SevenBag();
  private gravityTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;

  constructor() {
    this.current = this.freshPiece(this.nextType());
  }

  restart(): void {
    this.grid = createGrid();
    this.hold = null;
    this.holdUsed = false;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.softDropping = false;
    this.lastActionWasRotation = false;
    this.lastTSpin = 'none';
    this.queue = [];
    this.bag = new SevenBag();
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.current = this.freshPiece(this.nextType());
  }

  /** The pieces shown in the "next" panel. */
  nextPieces(): PieceType[] {
    return this.queue.slice(0, NEXT_COUNT);
  }

  setSoftDrop(active: boolean): void {
    this.softDropping = active;
  }

  dropInterval(): number {
    const gravity = gravityIntervalMs(this.level);
    return this.softDropping ? Math.min(gravity, SOFT_DROP_INTERVAL_MS) : gravity;
  }

  /** Advance gravity and the lock delay by a time step. */
  update(dt: number): void {
    if (this.gameOver) return;

    this.gravityTimer += dt;
    for (let guard = 0; guard < 60; guard++) {
      const interval = this.dropInterval();
      if (this.gravityTimer < interval) break;
      this.gravityTimer -= interval;
      if (!this.stepDown()) {
        this.gravityTimer = 0;
        break;
      }
    }

    if (this.isGrounded()) {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lockPiece();
    } else {
      this.lockTimer = 0;
    }
  }

  move(dx: number): boolean {
    if (this.gameOver) return false;
    if (!this.canMove(dx, 0)) return false;
    this.current.x += dx;
    this.lastActionWasRotation = false;
    if (this.isGrounded()) this.resetLockDelay();
    return true;
  }

  /** SRS rotation. dir is 1 for clockwise, -1 for anti clockwise. */
  rotate(dir: 1 | -1): boolean {
    if (this.gameOver || this.current.type === 'O') return false;
    const from = this.current.rotation;
    const to = (((from + (dir === 1 ? 1 : 3)) % 4) as Rotation);
    for (const [dx, dy] of kicksFor(this.current.type, from, to)) {
      const nx = this.current.x + dx;
      const ny = this.current.y + dy;
      if (collides(this.grid, cellsOf(this.current.type, to), nx, ny)) continue;
      this.current.x = nx;
      this.current.y = ny;
      this.current.rotation = to;
      this.lastActionWasRotation = true;
      if (this.isGrounded()) this.resetLockDelay();
      return true;
    }
    return false;
  }

  hardDrop(): void {
    if (this.gameOver) return;
    const distance = this.ghostDistance();
    this.current.y += distance;
    this.score += distance * 2;
    this.lockPiece();
  }

  /** Swap the current piece with the hold slot (once per drop). */
  holdPiece(): void {
    if (this.gameOver || this.holdUsed) return;
    const swapped = this.hold;
    this.hold = this.current.type;
    this.holdUsed = true;
    this.spawn(swapped ?? this.nextType());
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
  }

  isGrounded(): boolean {
    return !this.canMove(0, 1);
  }

  ghostDistance(): number {
    let distance = 0;
    while (this.canMove(0, distance + 1)) distance++;
    return distance;
  }

  ghostY(): number {
    return this.current.y + this.ghostDistance();
  }

  lockPiece(): void {
    const { type, rotation, x, y } = this.current;
    const cells = cellsOf(type, rotation);
    const tspin = detectTSpin(this.grid, type, rotation, x, y, this.lastActionWasRotation);
    this.lastTSpin = tspin;
    merge(this.grid, cells, x, y, type);

    const lockedAboveField = cells.every(([, cy]) => y + cy < HIDDEN_ROWS);
    const rows = fullRows(this.grid);
    clearRows(this.grid, rows);

    if (rows.length > 0) {
      this.combo += 1;
      const result = clearScore(rows.length, tspin, this.level, this.backToBack, this.combo);
      this.score += result.score;
      this.backToBack = result.difficult;
      this.lines += rows.length;
      this.level = Math.floor(this.lines / 10) + 1;
    } else {
      if (tspin !== 'none') this.score += baseClearScore(0, tspin) * this.level;
      this.combo = -1;
    }

    this.holdUsed = false;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;

    if (lockedAboveField) {
      this.gameOver = true;
      return;
    }
    this.spawn(this.nextType());
  }

  private freshPiece(type: PieceType): ActivePiece {
    return { type, rotation: 0, x: SPAWN_X, y: SPAWN_Y };
  }

  private spawn(type: PieceType): void {
    this.current = this.freshPiece(type);
    this.lastActionWasRotation = false;
    if (collides(this.grid, cellsOf(type, 0), SPAWN_X, SPAWN_Y)) this.gameOver = true;
  }

  private nextType(): PieceType {
    while (this.queue.length < NEXT_COUNT + 1) this.queue.push(this.bag.next());
    return this.queue.shift() as PieceType;
  }

  private stepDown(): boolean {
    if (!this.canMove(0, 1)) return false;
    this.current.y += 1;
    this.lastActionWasRotation = false;
    if (this.softDropping) this.score += 1;
    this.lockTimer = 0;
    return true;
  }

  private canMove(dx: number, dy: number, rotation: Rotation = this.current.rotation): boolean {
    return !collides(
      this.grid,
      cellsOf(this.current.type, rotation),
      this.current.x + dx,
      this.current.y + dy,
    );
  }

  private resetLockDelay(): void {
    if (this.lockResets >= MAX_LOCK_RESETS) return;
    this.lockTimer = 0;
    this.lockResets++;
  }
}

// Re-exported for convenience of the renderer and tests.
export type { CellCoord, Grid, TSpin };
