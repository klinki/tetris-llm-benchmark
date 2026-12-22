import {
  COLS,
  ROWS,
  LINE_SCORES,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  MIN_SOFT_DROP_MS,
  NEXT_COUNT,
  SOFT_DROP_FACTOR,
  gravityMsForLevel,
  type Cell,
  type PieceType,
} from './constants.js';
import { SPAWN_X, SPAWN_Y, getCells, getKicks } from './tetromino.js';
import { SevenBag } from './randomizer.js';

export interface ActivePiece {
  type: PieceType;
  rotation: number;
  x: number;
  y: number;
}

export type TSpinKind = 'none' | 'mini' | 'full';

export interface LockResult {
  lines: number;
  tspin: TSpinKind;
  backToBack: boolean;
  combo: number;
  points: number;
  perfectClear: boolean;
}

type LastAction = 'spawn' | 'move' | 'rotate' | 'drop';

const CORNERS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [2, 0],
  [0, 2],
  [2, 2],
];

/** Indices into CORNERS for the two corners facing T's pointing direction. */
const FRONT_CORNERS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], // 0: pointing up
  [1, 3], // 1: pointing right
  [2, 3], // 2: pointing down
  [0, 2], // 3: pointing left
];

/**
 * Headless Tetris engine implementing the Tetris Guideline:
 * 7-bag randomizer, SRS + wall kicks, ghost piece, hold, next queue,
 * lock delay (move reset with cap), Guideline scoring, gravity, and top-out.
 */
export class TetrisGame {
  board!: Cell[][];
  active!: ActivePiece;
  holdPiece: PieceType | null = null;
  canHold = true;
  nextQueue: PieceType[] = [];

  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;
  paused = false;

  lastLock: LockResult | null = null;

  private bag: SevenBag;
  private readonly rng: () => number;
  private gravityAcc = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private softDrop = false;
  private lastAction: LastAction = 'spawn';
  private lastKickIndex = 0;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
    this.bag = new SevenBag(rng);
    this.reset();
  }

  reset(): void {
    this.board = Array.from({ length: ROWS }, () =>
      Array<Cell>(COLS).fill(null),
    );
    this.holdPiece = null;
    this.canHold = true;
    this.nextQueue = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.paused = false;
    this.lastLock = null;
    this.bag = new SevenBag(this.rng);
    this.refillQueue();
    this.spawnNext();
  }

  private refillQueue(): void {
    while (this.nextQueue.length < NEXT_COUNT + 1) {
      this.nextQueue.push(this.bag.next());
    }
  }

  private spawnNext(type?: PieceType): void {
    let nextType = type;
    if (!nextType) {
      this.refillQueue();
      nextType = this.nextQueue.shift()!;
      this.refillQueue();
    }
    this.active = { type: nextType, rotation: 0, x: SPAWN_X[nextType], y: SPAWN_Y };
    this.gravityAcc = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastAction = 'spawn';
    this.lastKickIndex = 0;
    if (this.collides(this.active.type, this.active.rotation, this.active.x, this.active.y)) {
      this.gameOver = true;
    }
  }

  /** Returns true if any cell of the piece overlaps walls, floor or locked blocks. */
  collides(type: PieceType, rotation: number, x: number, y: number): boolean {
    for (const cell of getCells(type, rotation, x, y)) {
      if (cell.x < 0 || cell.x >= COLS || cell.y >= ROWS) return true;
      if (cell.y >= 0 && this.board[cell.y][cell.x] !== null) return true;
    }
    return false;
  }

  isGrounded(): boolean {
    const { type, rotation, x, y } = this.active;
    return this.collides(type, rotation, x, y + 1);
  }

  getGhostY(): number {
    const { type, rotation, x } = this.active;
    let y = this.active.y;
    while (!this.collides(type, rotation, x, y + 1)) y++;
    return y;
  }

  private canPlay(): boolean {
    return !this.gameOver && !this.paused;
  }

  private resetLockDelay(): void {
    if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  move(dx: number): boolean {
    if (!this.canPlay()) return false;
    const { type, rotation, x, y } = this.active;
    if (this.collides(type, rotation, x + dx, y)) return false;
    this.active.x += dx;
    this.lastAction = 'move';
    this.resetLockDelay();
    return true;
  }

  /** dir: 1 = clockwise (up/x), -1 = counter-clockwise (z/left ctrl). */
  rotate(dir: 1 | -1): boolean {
    if (!this.canPlay()) return false;
    const { type, rotation, x, y } = this.active;
    const to = (rotation + dir + 4) % 4;
    const kicks = getKicks(type, rotation, to);
    for (let i = 0; i < kicks.length; i++) {
      const nx = x + kicks[i].x;
      const ny = y - kicks[i].y; // kick table uses y-up
      if (!this.collides(type, to, nx, ny)) {
        this.active.rotation = to;
        this.active.x = nx;
        this.active.y = ny;
        this.lastAction = 'rotate';
        this.lastKickIndex = i;
        this.resetLockDelay();
        return true;
      }
    }
    return false;
  }

  setSoftDrop(active: boolean): void {
    this.softDrop = active;
  }

  /** Advance gravity, soft drop and lock delay by dt milliseconds. */
  update(dt: number): void {
    if (!this.canPlay() || dt <= 0) return;

    if (this.softDrop) {
      const interval = Math.max(
        gravityMsForLevel(this.level) / SOFT_DROP_FACTOR,
        MIN_SOFT_DROP_MS,
      );
      this.gravityAcc += dt;
      while (this.gravityAcc >= interval) {
        this.gravityAcc -= interval;
        if (!this.dropOneRow(true)) break;
      }
    } else {
      const interval = gravityMsForLevel(this.level);
      this.gravityAcc += dt;
      while (this.gravityAcc >= interval) {
        this.gravityAcc -= interval;
        if (!this.dropOneRow(false)) {
          this.gravityAcc = 0;
          break;
        }
      }
    }

    if (this.gameOver) return;
    if (this.isGrounded()) {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY_MS) {
        this.lockPiece();
      }
    } else {
      this.lockTimer = 0;
    }
  }

  private dropOneRow(manual: boolean): boolean {
    const { type, rotation, x, y } = this.active;
    if (this.collides(type, rotation, x, y + 1)) return false;
    this.active.y++;
    if (manual) {
      this.score += 1;
      this.lastAction = 'drop';
    }
    return true;
  }

  hardDrop(): number {
    if (!this.canPlay()) return 0;
    const targetY = this.getGhostY();
    const distance = targetY - this.active.y;
    this.active.y = targetY;
    this.score += 2 * distance;
    this.lockPiece();
    return distance;
  }

  hold(): boolean {
    if (!this.canPlay() || !this.canHold) return false;
    const current = this.active.type;
    if (this.holdPiece === null) {
      this.holdPiece = current;
      this.spawnNext();
    } else {
      const swap = this.holdPiece;
      this.holdPiece = current;
      this.spawnNext(swap);
    }
    this.canHold = false;
    return true;
  }

  togglePause(): void {
    if (!this.gameOver) this.paused = !this.paused;
  }

  /** Exposed for tests and direct placement. */
  lockPiece(): void {
    if (this.gameOver) return;
    const { type, rotation, x, y } = this.active;
    const cells = getCells(type, rotation, x, y);

    const tspin = this.detectTSpin();

    // Lock out: piece locks completely above the visible playfield.
    if (cells.every((c) => c.y < 0)) {
      this.gameOver = true;
      return;
    }

    for (const c of cells) {
      if (c.y >= 0) this.board[c.y][c.x] = type;
    }

    const remaining: Cell[][] = this.board.filter((row) =>
      row.some((cell) => cell === null),
    );
    const cleared = ROWS - remaining.length;
    while (remaining.length < ROWS) {
      remaining.unshift(Array<Cell>(COLS).fill(null));
    }
    this.board = remaining;

    this.applyScoring(cleared, tspin);
    this.canHold = true;
    this.spawnNext();
  }

  private isCornerOccupied(cx: number, cy: number): boolean {
    if (cx < 0 || cx >= COLS || cy >= ROWS) return true;
    if (cy < 0) return false;
    return this.board[cy][cx] !== null;
  }

  private detectTSpin(): TSpinKind {
    if (this.active.type !== 'T' || this.lastAction !== 'rotate') {
      return 'none';
    }
    const { x, y, rotation } = this.active;
    const occupied = CORNERS.map(([dx, dy]) =>
      this.isCornerOccupied(x + dx, y + dy),
    );
    const count = occupied.filter(Boolean).length;
    if (count < 3) return 'none';
    const [f1, f2] = FRONT_CORNERS[rotation & 3];
    if ((occupied[f1] && occupied[f2]) || this.lastKickIndex === 4) {
      return 'full';
    }
    return 'mini';
  }

  private applyScoring(cleared: number, tspin: TSpinKind): void {
    let base = 0;
    let difficult = false;

    if (tspin === 'full') {
      base = [400, 800, 1200, 1600][cleared] ?? 1600;
      difficult = cleared > 0;
    } else if (tspin === 'mini') {
      base = [100, 200, 400, 400][cleared] ?? 400;
      difficult = false;
    } else {
      base = LINE_SCORES[cleared] ?? LINE_SCORES[4];
      difficult = cleared === 4;
    }

    let points = base * this.level;
    let b2bApplied = false;
    if (difficult && this.backToBack) {
      points = Math.floor(points * 1.5);
      b2bApplied = true;
    }

    if (cleared > 0) {
      this.combo++;
      if (this.combo > 0) {
        points += 50 * this.combo * this.level;
      }
      this.backToBack = difficult;
    } else {
      this.combo = -1;
    }

    const perfectClear = this.board.every((row) => row.every((c) => c === null));
    if (perfectClear && cleared > 0) {
      points += ([0, 800, 1200, 1800, 2000][cleared] ?? 2000) * this.level;
    }

    this.score += points;
    this.lines += cleared;
    this.level = Math.floor(this.lines / 10) + 1;

    this.lastLock = {
      lines: cleared,
      tspin,
      backToBack: b2bApplied,
      combo: this.combo,
      points,
      perfectClear,
    };
  }
}
