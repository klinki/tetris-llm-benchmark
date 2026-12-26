import { SevenBag } from './bag.js';
import { clearLines, collides, createBoard, isOccupied, type Board } from './board.js';
import {
  HIDDEN_ROWS,
  LINES_PER_LEVEL,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  MESSAGE_DURATION_MS,
  NEXT_COUNT,
  SOFT_DROP_FACTOR,
  SPAWN_X,
  SPAWN_Y,
} from './constants.js';
import { getCells, getKicks, type ActivePiece, type PieceType, type Rotation } from './pieces.js';
import { scoreClear, type Spin } from './scoring.js';

export type GameState = 'playing' | 'gameover';

export interface Stats {
  score: number;
  lines: number;
  level: number;
  /** Number of consecutive line-clearing locks so far. */
  combo: number;
  backToBack: boolean;
}

export interface Message {
  lines: readonly string[];
  remaining: number;
}

/**
 * Game rules and state. Has no dependencies on the browser so it can be tested headlessly.
 * Coordinates: x grows to the right, y grows downwards, y = HIDDEN_ROWS is the first visible row.
 */
export class Game {
  board: Board = createBoard();
  active!: ActivePiece;
  hold: PieceType | null = null;
  readonly next: PieceType[] = [];
  readonly stats: Stats = { score: 0, lines: 0, level: 1, combo: 0, backToBack: false };
  state: GameState = 'playing';
  message: Message | null = null;

  private bag: SevenBag;
  private holdUsed = false;
  private softDropping = false;
  private lockTimer = 0;
  private lockResets = 0;
  private gravityTimer = 0;
  /** Whether the piece was last moved by a rotation, which is what makes a lock a T-spin. */
  private lastActionWasRotation = false;
  private lastKick = 0;

  constructor(private readonly random: () => number = Math.random) {
    this.bag = new SevenBag(random);
    this.start();
  }

  restart(): void {
    this.start();
  }

  get canHold(): boolean {
    return this.state === 'playing' && !this.holdUsed;
  }

  /** Seconds per row at the current level, converted to milliseconds (Guideline gravity curve). */
  get gravityIntervalMs(): number {
    const { level } = this.stats;
    const speed = Math.max(0.001, 0.8 - (level - 1) * 0.007);
    return Math.pow(speed, level - 1) * 1000;
  }

  /** Advances the game by dt milliseconds: gravity, soft drop and lock delay. */
  update(dt: number): void {
    if (this.state !== 'playing') return;
    if (this.message) {
      this.message.remaining -= dt;
      if (this.message.remaining <= 0) this.message = null;
    }

    if (this.isGrounded()) {
      this.gravityTimer = 0;
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lockPiece();
      return;
    }
    this.lockTimer = 0;
    this.gravityTimer += dt;
    const interval = this.gravityIntervalMs / (this.softDropping ? SOFT_DROP_FACTOR : 1);
    while (this.gravityTimer >= interval && this.fall()) {
      this.gravityTimer -= interval;
    }
  }

  move(dx: -1 | 1): boolean {
    const piece = this.active;
    if (this.state !== 'playing' || this.collidesAt(piece.x + dx, piece.y)) return false;
    piece.x += dx;
    this.lastActionWasRotation = false;
    this.resetLockDelay();
    return true;
  }

  /** Rotates the piece clockwise (1) or counter-clockwise (-1), applying SRS wall kicks. */
  rotate(dir: 1 | -1): boolean {
    const piece = this.active;
    if (this.state !== 'playing' || piece.type === 'O') return false;

    const from = piece.rotation;
    const to = (((piece.rotation + dir) % 4) + 4) % 4 as Rotation;
    const cells = getCells(piece.type, to);
    const kicks = getKicks(piece.type, from, to);

    for (let i = 0; i < kicks.length; i++) {
      // Kick tables use y-up coordinates, so the vertical offset is inverted.
      const x = piece.x + kicks[i][0];
      const y = piece.y - kicks[i][1];
      if (collides(this.board, cells, x, y)) continue;
      piece.x = x;
      piece.y = y;
      piece.rotation = to;
      this.lastActionWasRotation = true;
      this.lastKick = i;
      this.resetLockDelay();
      return true;
    }
    return false;
  }

  /** Soft drop starts with an immediate step, then keeps falling faster while held. */
  startSoftDrop(): void {
    if (this.state !== 'playing') return;
    this.softDropping = true;
    this.fall();
  }

  stopSoftDrop(): void {
    this.softDropping = false;
  }

  hardDrop(): void {
    if (this.state !== 'playing') return;
    const piece = this.active;
    let distance = 0;
    while (!this.collidesAt(piece.x, piece.y + 1)) {
      piece.y++;
      distance++;
    }
    this.stats.score += distance * 2;
    this.lockPiece();
  }

  holdPiece(): void {
    if (!this.canHold) return;
    const current = this.active.type;
    const swapped = this.hold;
    this.hold = current;
    if (swapped) this.spawn(swapped);
    else this.spawnNext();
    this.holdUsed = true;
  }

  /** Row the active piece would land on if hard dropped. */
  getGhostY(): number {
    const { x, y } = this.active;
    let ghostY = y;
    while (!this.collidesAt(x, ghostY + 1)) ghostY++;
    return ghostY;
  }

  private start(): void {
    this.bag = new SevenBag(this.random);
    this.board = createBoard();
    Object.assign(this.stats, { score: 0, lines: 0, level: 1, combo: 0, backToBack: false });
    this.hold = null;
    this.message = null;
    this.state = 'playing';
    this.next.length = 0;
    this.refillQueue();
    this.spawnNext();
  }

  private refillQueue(): void {
    while (this.next.length < NEXT_COUNT) this.next.push(this.bag.next());
  }

  private spawnNext(): void {
    const type = this.next.shift()!;
    this.refillQueue();
    this.spawn(type);
  }

  private spawn(type: PieceType): void {
    this.active = { type, rotation: 0, x: SPAWN_X, y: SPAWN_Y };
    this.holdUsed = false;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.gravityTimer = 0;
    this.lastActionWasRotation = false;

    // Block out: the piece overlaps the stack at spawn.
    if (this.collidesAt(SPAWN_X, SPAWN_Y)) {
      this.state = 'gameover';
      return;
    }
    // The spawn row is hidden, so the piece immediately drops into view when nothing blocks it.
    if (!this.collidesAt(SPAWN_X, SPAWN_Y + 1)) this.active.y++;
  }

  private isGrounded(): boolean {
    const { x, y } = this.active;
    return this.collidesAt(x, y + 1);
  }

  private collidesAt(x: number, y: number): boolean {
    const { type, rotation } = this.active;
    return collides(this.board, getCells(type, rotation), x, y);
  }

  /** Moves the piece down one row. Returns false when it is resting on the stack or floor. */
  private fall(): boolean {
    const piece = this.active;
    if (this.collidesAt(piece.x, piece.y + 1)) {
      this.gravityTimer = 0;
      return false;
    }
    piece.y++;
    this.lastActionWasRotation = false;
    if (this.softDropping) this.stats.score += 1;
    return true;
  }

  private resetLockDelay(): void {
    if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private lockPiece(): void {
    const { type, rotation, x, y } = this.active;
    const cells = getCells(type, rotation);
    for (const cell of cells) this.board[y + cell.y][x + cell.x] = type;

    // Lock out: the piece locked entirely above the visible field.
    const lockOut = cells.every((cell) => y + cell.y < HIDDEN_ROWS);
    const spin: Spin = type === 'T' && this.lastActionWasRotation ? this.detectTSpin() : 'none';
    const lines = clearLines(this.board);
    this.applyScore(lines, spin);

    if (lockOut) {
      this.state = 'gameover';
      return;
    }
    this.spawnNext();
  }

  /** Three-corner rule: at least three corners of the T's box must be occupied by the stack or walls. */
  private detectTSpin(): Spin {
    const { x, y, rotation } = this.active;
    // Corners: top-left, top-right, bottom-left, bottom-right of the 3 × 3 box.
    const corners = [
      [x, y],
      [x + 2, y],
      [x, y + 2],
      [x + 2, y + 2],
    ].map(([cx, cy]) => isOccupied(this.board, cx, cy));
    if (corners.filter(Boolean).length < 3) return 'none';

    // A full T-spin needs both corners on the side the T points to, otherwise it is a mini spin...
    const FRONT_CORNERS: Record<Rotation, [number, number]> = { 0: [0, 1], 1: [1, 3], 2: [2, 3], 3: [0, 2] };
    const [a, b] = FRONT_CORNERS[rotation];
    // ...unless the piece was rotated in with the last kick, which always counts as a full spin.
    return (corners[a] && corners[b]) || this.lastKick === 4 ? 'full' : 'mini';
  }

  private applyScore(lines: number, spin: Spin): void {
    const stats = this.stats;
    const result = scoreClear({
      lines,
      spin,
      level: stats.level,
      backToBack: stats.backToBack,
      combo: stats.combo,
      perfectClear: lines > 0 && this.board.every((row) => row.every((square) => square === 0)),
    });

    stats.score += result.points;
    stats.backToBack = result.backToBack;
    if (lines > 0) {
      stats.combo++;
      stats.lines += lines;
      stats.level = Math.floor(stats.lines / LINES_PER_LEVEL) + 1;
    } else {
      stats.combo = 0;
    }
    if (result.label.length > 0) this.message = { lines: result.label, remaining: MESSAGE_DURATION_MS };
  }
}
