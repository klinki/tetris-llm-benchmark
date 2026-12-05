import { Board } from './board.js';
import {
  HIDDEN_ROWS,
  LINE_CLEAR_DELAY,
  LOCK_DELAY,
  MAX_LEVEL,
  MAX_LOCK_MOVES,
  NEXT_COUNT,
  SOFT_DROP_FACTOR,
  SPAWN_X,
  SPAWN_Y,
} from './constants.js';
import { getCells, pieceValue, type PieceType, type Rotation } from './pieces.js';
import { Bag, mulberry32 } from './randomizer.js';
import { getKicks } from './srs.js';

export type Status = 'playing' | 'clearing' | 'over';
export type TSpin = 'none' | 'mini' | 'full';

export interface ActivePiece {
  type: PieceType;
  rot: Rotation;
  /** Top-left corner of the piece's bounding box. */
  x: number;
  y: number;
}

/** Guideline scoring, indexed by the number of lines cleared. */
const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600];
const MINI_TSPIN_SCORES = [100, 200, 400, 400];
const PERFECT_CLEAR_SCORES = [0, 800, 1200, 1800, 2000];
const PERFECT_CLEAR_B2B_TETRIS = 3200;
const COMBO_SCORE = 50;
const SOFT_DROP_SCORE = 1;
const HARD_DROP_SCORE = 2;

/** Corner indices of the T piece box, per rotation, that its stem points to. */
const FRONT_CORNERS: Record<Rotation, readonly [number, number]> = {
  0: [0, 1],
  1: [1, 3],
  2: [2, 3],
  3: [0, 2],
};

/** Seconds a piece takes to fall one row at a given level. */
export function gravitySeconds(level: number): number {
  const capped = Math.min(level, MAX_LEVEL);
  return Math.pow(0.8 - (capped - 1) * 0.007, capped - 1);
}

/** All of the game rules, free of any rendering or input code. */
export class Tetris {
  readonly board = new Board();
  /** Upcoming pieces, nearest first. */
  readonly queue: PieceType[] = [];
  current: ActivePiece;
  held: PieceType | null = null;
  status: Status = 'playing';
  /** Rows being removed while `status` is `clearing`. */
  clearingRows: number[] = [];
  score = 0;
  lines = 0;
  level = 1;
  /** Number of consecutive line clears, -1 when there is no combo. */
  combo = -1;
  backToBack = false;
  /** Set while the down key is held. */
  softDropping = false;

  private readonly bag: Bag;
  private canHold = true;
  private gravityTimer = 0;
  private lockTimer = 0;
  private lockMoves = 0;
  private lowestY = 0;
  private lastMoveWasRotation = false;
  private lastKickIndex = 0;
  private clearTimer = 0;

  constructor(seed: number = Date.now()) {
    this.bag = new Bag(mulberry32(seed));
    this.current = { type: this.bag.next(), rot: 0, x: SPAWN_X, y: SPAWN_Y };
    this.refillQueue();
    this.spawn(this.current.type);
  }

  restart(): void {
    this.board.reset();
    this.queue.length = 0;
    this.refillQueue();
    this.held = null;
    this.canHold = true;
    this.status = 'playing';
    this.clearingRows = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.softDropping = false;
    this.spawn(this.takeFromQueue());
  }

  /** Advances the game by `dt` seconds. */
  update(dt: number): void {
    if (this.status === 'clearing') {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) this.finishLineClear();
      return;
    }
    if (this.status !== 'playing') return;

    this.gravityTimer += this.softDropping ? dt * SOFT_DROP_FACTOR : dt;
    const interval = gravitySeconds(this.level);
    while (this.gravityTimer >= interval && this.status === 'playing') {
      this.gravityTimer -= interval;
      if (!this.stepDown()) break;
    }

    if (this.status !== 'playing') return;
    if (this.canMove(0, 1)) {
      this.lockTimer = 0;
    } else {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY) this.lockPiece();
    }
  }

  /** Moves the piece sideways. Returns false when it is blocked. */
  move(dx: number): boolean {
    if (this.status !== 'playing' || !this.canMove(dx, 0)) return false;
    this.current.x += dx;
    this.lastMoveWasRotation = false;
    this.touchLockDelay();
    return true;
  }

  /** Rotates the piece, 1 for clockwise and -1 for counter-clockwise. */
  rotate(direction: 1 | -1): boolean {
    if (this.status !== 'playing') return false;
    const from = this.current.rot;
    const to = ((from + direction + 4) % 4) as Rotation;
    const cells = getCells(this.current.type, to);
    const kicks = getKicks(this.current.type, from, to);
    for (let i = 0; i < kicks.length; i++) {
      const [kx, ky] = kicks[i];
      if (this.board.collides(cells, this.current.x + kx, this.current.y + ky)) continue;
      this.current.rot = to;
      this.current.x += kx;
      this.current.y += ky;
      this.lastMoveWasRotation = true;
      this.lastKickIndex = i;
      this.touchLockDelay();
      this.noteLowestRow();
      return true;
    }
    return false;
  }

  /** Drops the piece straight down and locks it immediately. */
  hardDrop(): void {
    if (this.status !== 'playing') return;
    const distance = this.ghostY() - this.current.y;
    this.current.y += distance;
    this.score += distance * HARD_DROP_SCORE;
    this.lockPiece();
  }

  /** Swaps the current piece with the held one. Allowed once per piece. */
  hold(): boolean {
    if (this.status !== 'playing' || !this.canHold) return false;
    const previous = this.held;
    this.held = this.current.type;
    this.canHold = false;
    this.spawn(previous ?? this.takeFromQueue());
    return true;
  }

  /** Row the piece would land on if dropped right now. */
  ghostY(): number {
    const { type, rot, x, y } = this.current;
    const cells = getCells(type, rot);
    let landing = y;
    while (!this.board.collides(cells, x, landing + 1)) landing++;
    return landing;
  }

  private canMove(dx: number, dy: number): boolean {
    const { type, rot, x, y } = this.current;
    return !this.board.collides(getCells(type, rot), x + dx, y + dy);
  }

  /** Moves the piece down one row. Returns false when it is resting. */
  private stepDown(): boolean {
    if (!this.canMove(0, 1)) return false;
    this.current.y++;
    if (this.softDropping) this.score += SOFT_DROP_SCORE;
    this.lastMoveWasRotation = false;
    this.noteLowestRow();
    return true;
  }

  /** Reaching a new lowest row refreshes the lock delay allowance. */
  private noteLowestRow(): void {
    if (this.current.y > this.lowestY) {
      this.lowestY = this.current.y;
      this.lockMoves = 0;
      this.lockTimer = 0;
    }
  }

  private touchLockDelay(): void {
    if (this.lockMoves < MAX_LOCK_MOVES) this.lockTimer = 0;
    this.lockMoves++;
  }

  private spawn(type: PieceType): void {
    this.current = { type, rot: 0, x: SPAWN_X, y: SPAWN_Y };
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockMoves = 0;
    this.lowestY = SPAWN_Y;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    // Top out: the piece cannot enter the playfield.
    if (this.board.collides(getCells(type, 0), SPAWN_X, SPAWN_Y)) this.status = 'over';
  }

  private spawnNext(): void {
    this.canHold = true;
    this.spawn(this.takeFromQueue());
  }

  private takeFromQueue(): PieceType {
    const type = this.queue.shift() as PieceType;
    this.refillQueue();
    return type;
  }

  private refillQueue(): void {
    while (this.queue.length < NEXT_COUNT) this.queue.push(this.bag.next());
  }

  private lockPiece(): void {
    const { type, rot, x, y } = this.current;
    const cells = getCells(type, rot);
    this.board.lock(cells, x, y, pieceValue(type));

    const tspin = this.detectTSpin();
    const rows = this.board.fullRows();
    if (rows.length > 0) {
      this.scoreLines(rows.length, tspin);
      this.clearingRows = rows;
      this.clearTimer = LINE_CLEAR_DELAY;
      this.status = 'clearing';
      return;
    }

    if (tspin !== 'none') this.scoreLines(0, tspin);
    this.combo = -1;
    // Lock out: the piece came to rest completely above the visible field.
    if (cells.every(([, cy]) => y + cy < HIDDEN_ROWS)) {
      this.status = 'over';
    } else {
      this.spawnNext();
    }
  }

  private finishLineClear(): void {
    const count = this.clearingRows.length;
    this.board.clearRows(this.clearingRows);
    this.clearingRows = [];
    this.lines += count;
    this.level = Math.floor(this.lines / 10) + 1;
    if (this.board.isEmpty()) {
      const base = count === 4 && this.backToBack ? PERFECT_CLEAR_B2B_TETRIS : PERFECT_CLEAR_SCORES[count];
      this.score += base * this.level;
    }
    this.status = 'playing';
    this.spawnNext();
  }

  private scoreLines(count: number, tspin: TSpin): void {
    const table = tspin === 'full' ? TSPIN_SCORES : tspin === 'mini' ? MINI_TSPIN_SCORES : LINE_SCORES;
    let base = table[count];
    // Tetrises and T-spin line clears are "difficult" and chain back-to-back.
    const difficult = count > 0 && (tspin === 'full' || count === 4);
    if (difficult && this.backToBack) base *= 1.5;
    this.score += base * this.level;

    if (count > 0) {
      this.combo++;
      if (this.combo > 0) this.score += COMBO_SCORE * this.combo * this.level;
      this.backToBack = difficult;
    }
  }

  /** The 3-corner rule: a T whose last move was a rotation into 3 solid corners. */
  private detectTSpin(): TSpin {
    const { type, rot, x, y } = this.current;
    if (type !== 'T' || !this.lastMoveWasRotation) return 'none';

    const corners: [number, number][] = [
      [x, y],
      [x + 2, y],
      [x, y + 2],
      [x + 2, y + 2],
    ];
    const filled = corners.map(([cx, cy]) => this.board.isOccupied(cx, cy));
    if (filled.filter(Boolean).length < 3) return 'none';

    const front = FRONT_CORNERS[rot];
    const frontFilled = front.every((index) => filled[index]);
    // The last kick of the table is the classic T-spin triple slot.
    return frontFilled || this.lastKickIndex === 4 ? 'full' : 'mini';
  }
}
