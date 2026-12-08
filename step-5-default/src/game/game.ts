import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  HARD_DROP_SCORE,
  HIDDEN_ROWS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  PIECES,
  SOFT_DROP_SCORE,
  VISIBLE_ROWS,
  createEmptyBoard,
  getWallKicks,
  type ActivePiece,
  type Cell,
  type Direction,
  type Matrix,
  type PieceType,
  type RandomSource,
  type Rotation,
} from './constants.js';
import { SevenBagRandomizer } from './seven-bag.js';

export type GameStatus = 'playing' | 'paused' | 'gameover';
export type SpinType = 'full' | 'mini';

export interface ClearEvent {
  type: 'clear';
  lines: number;
  points: number;
  spin: SpinType | null;
  backToBack: boolean;
  perfectClear: boolean;
  label: string;
}

export type GameEvent =
  | ClearEvent
  | { type: 'hold' }
  | { type: 'level'; level: number }
  | { type: 'gameover'; score: number }
  | { type: 'pause'; status: 'paused' | 'playing' }
  | { type: 'restart' };

export interface GameOptions {
  random?: RandomSource;
  onEvent?: (event: GameEvent) => void;
}

const LINE_SCORES = [0, 100, 300, 500, 800] as const;
const T_SPIN_SCORES = [0, 800, 1200, 1600] as const;
const MINI_T_SPIN_SCORES = [0, 100, 200, 400] as const;
const PERFECT_CLEAR_SCORES = [0, 800, 1200, 1800, 2000] as const;
const LINE_NAMES = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'] as const;

/**
 * Framework-independent Tetris rules engine. Time is supplied in milliseconds
 * by update(), which keeps the rules deterministic and straightforward to test.
 */
export class Game {
  board: Cell[][] = createEmptyBoard();
  active: ActivePiece | null = null;
  queue: PieceType[] = [];
  held: PieceType | null = null;
  canHold = true;
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  status: GameStatus = 'playing';
  softDropping = false;

  private readonly random: RandomSource;
  private readonly onEvent?: (event: GameEvent) => void;
  private bag = new SevenBagRandomizer();
  private gravityAccumulator = 0;
  private lockElapsed = 0;
  private lockResets = 0;
  private lowestY = 0;
  private lastActionWasRotation = false;
  private lastKickIndex = -1;

  constructor(options: GameOptions = {}) {
    this.random = options.random ?? Math.random;
    this.onEvent = options.onEvent;
    this.reset();
  }

  reset(): void {
    this.board = createEmptyBoard();
    this.queue = [];
    this.held = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.status = 'playing';
    this.softDropping = false;
    this.bag = new SevenBagRandomizer(this.random);
    this.ensureQueue();
    this.spawnNext();
    this.onEvent?.({ type: 'restart' });
  }

  get visibleRows(): Cell[][] {
    return this.board.slice(HIDDEN_ROWS);
  }

  get nextPieces(): readonly PieceType[] {
    return this.queue.slice(0, 5);
  }

  get ghostY(): number | null {
    if (!this.active) return null;
    let y = this.active.y;
    while (!this.collides({ ...this.active, y: y + 1 })) y += 1;
    return y;
  }

  get gravityInterval(): number {
    return this.getGravityInterval(this.level);
  }

  getGravityInterval(level = this.level): number {
    const secondsPerRow = Math.pow(0.8 - (level - 1) * 0.007, level - 1);
    return Math.max(16, secondsPerRow * 1000);
  }

  update(deltaMs: number): void {
    if (this.status !== 'playing' || !this.active) return;

    const delta = Math.min(Math.max(deltaMs, 0), 100);
    this.gravityAccumulator += delta;
    const interval = this.softDropping
      ? Math.min(50, this.gravityInterval / 20)
      : this.gravityInterval;

    while (this.gravityAccumulator >= interval) {
      this.gravityAccumulator -= interval;
      if (!this.moveDown()) {
        this.gravityAccumulator = 0;
        break;
      }
      if (this.softDropping) this.score += SOFT_DROP_SCORE;
    }

    if (this.isGrounded()) {
      this.lockElapsed += delta;
      if (this.lockElapsed >= LOCK_DELAY_MS) this.lockPiece();
    } else {
      this.lockElapsed = 0;
    }
  }

  moveHorizontal(direction: Direction): boolean {
    return this.translate(direction, 0);
  }

  moveDown(manual = false): boolean {
    const moved = this.translate(0, 1);
    if (moved && manual) this.score += SOFT_DROP_SCORE;
    return moved;
  }

  rotate(direction: Direction): boolean {
    if (this.status !== 'playing' || !this.active) return false;

    const from = this.active.rotation;
    const to = (((from + direction) % 4) + 4) % 4 as Rotation;
    const kicks = getWallKicks(this.active.type, from, to);

    for (let index = 0; index < kicks.length; index += 1) {
      const kick = kicks[index] as { x: number; y: number };
      const candidate: ActivePiece = {
        ...this.active,
        rotation: to,
        x: this.active.x + kick.x,
        y: this.active.y + kick.y,
      };
      if (this.collides(candidate)) continue;

      this.active = candidate;
      this.lastActionWasRotation = true;
      this.lastKickIndex = index;
      this.resetLockDelay();
      return true;
    }
    return false;
  }

  setSoftDropping(enabled: boolean): void {
    this.softDropping = enabled && this.status === 'playing';
    if (!enabled) this.gravityAccumulator = 0;
  }

  hardDrop(): number {
    if (this.status !== 'playing' || !this.active) return 0;
    const targetY = this.ghostY;
    if (targetY === null) return 0;

    const distance = targetY - this.active.y;
    this.active.y = targetY;
    this.score += distance * HARD_DROP_SCORE;
    if (distance > 0) this.lastActionWasRotation = false;
    this.lockPiece();
    return distance;
  }

  hold(): boolean {
    if (this.status !== 'playing' || !this.active || !this.canHold) return false;

    const currentType = this.active.type;
    if (this.held === null) {
      this.held = currentType;
      this.spawnNext();
    } else {
      const swappedType = this.held;
      this.held = currentType;
      this.spawnPiece(swappedType);
    }

    this.canHold = false;
    this.onEvent?.({ type: 'hold' });
    return true;
  }

  togglePause(): void {
    if (this.status === 'gameover') return;
    this.status = this.status === 'paused' ? 'playing' : 'paused';
    this.softDropping = false;
    this.gravityAccumulator = 0;
    this.onEvent?.({ type: 'pause', status: this.status });
  }

  isGrounded(): boolean {
    return this.active !== null && this.collides({ ...this.active, y: this.active.y + 1 });
  }

  collides(piece: ActivePiece): boolean {
    const shape = PIECES[piece.type].states[piece.rotation] as Matrix;
    for (let row = 0; row < shape.length; row += 1) {
      const cells = shape[row] as readonly number[];
      for (let column = 0; column < cells.length; column += 1) {
        if (!cells[column]) continue;
        const x = piece.x + column;
        const y = piece.y + row;
        if (x < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT) return true;
        if (y >= 0 && this.board[y]?.[x] !== null) return true;
      }
    }
    return false;
  }

  private translate(dx: number, dy: number): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    const candidate = { ...this.active, x: this.active.x + dx, y: this.active.y + dy };
    if (this.collides(candidate)) return false;

    this.active = candidate;
    this.lastActionWasRotation = false;
    if (candidate.y > this.lowestY) {
      this.lowestY = candidate.y;
      this.lockResets = 0;
      this.lockElapsed = 0;
    }
    this.resetLockDelay();
    return true;
  }

  private resetLockDelay(): void {
    if (!this.active || !this.isGrounded() || this.lockResets >= MAX_LOCK_RESETS) return;
    this.lockElapsed = 0;
    this.lockResets += 1;
  }

  private ensureQueue(): void {
    while (this.queue.length < 7) this.queue.push(this.bag.next());
  }

  private spawnNext(): void {
    this.ensureQueue();
    const type = this.queue.shift();
    if (!type) return;
    this.ensureQueue();
    this.spawnPiece(type);
  }

  private spawnPiece(type: PieceType): void {
    this.active = { type, rotation: 0, x: PIECES[type].spawnX, y: 0 };
    this.gravityAccumulator = 0;
    this.lockElapsed = 0;
    this.lockResets = 0;
    this.lowestY = 0;
    this.lastActionWasRotation = false;
    this.lastKickIndex = -1;
    if (this.collides(this.active)) this.endGame();
  }

  private lockPiece(): void {
    if (!this.active || this.status !== 'playing') return;

    const piece = this.active;
    const shape = PIECES[piece.type].states[piece.rotation] as Matrix;
    const spin = this.detectTSpin(piece);
    let allCellsHidden = true;

    for (let row = 0; row < shape.length; row += 1) {
      const cells = shape[row] as readonly number[];
      for (let column = 0; column < cells.length; column += 1) {
        if (!cells[column]) continue;
        const x = piece.x + column;
        const y = piece.y + row;
        if (y < 0) continue;
        if (y >= HIDDEN_ROWS) allCellsHidden = false;
        this.board[y]![x] = piece.type;
      }
    }

    this.active = null;
    if (allCellsHidden) {
      this.endGame();
      return;
    }

    const clearedLines = this.clearLines();
    this.awardPoints(piece.type, clearedLines, spin);
    this.canHold = true;
    this.spawnNext();
  }

  private clearLines(): number {
    const hiddenRows = this.board.slice(0, HIDDEN_ROWS);
    const remainingVisibleRows = this.board
      .slice(HIDDEN_ROWS)
      .filter((row) => row.some((cell) => cell === null));
    const cleared = VISIBLE_ROWS - remainingVisibleRows.length;
    while (remainingVisibleRows.length < VISIBLE_ROWS) {
      remainingVisibleRows.unshift(Array<Cell>(BOARD_WIDTH).fill(null));
    }
    this.board = [...hiddenRows, ...remainingVisibleRows];
    return cleared;
  }

  private detectTSpin(piece: ActivePiece): SpinType | null {
    if (piece.type !== 'T' || !this.lastActionWasRotation) return null;

    const centerX = piece.x + 1;
    const centerY = piece.y + 1;
    const corners = {
      topLeft: this.isOccupied(centerX - 1, centerY - 1),
      topRight: this.isOccupied(centerX + 1, centerY - 1),
      bottomLeft: this.isOccupied(centerX - 1, centerY + 1),
      bottomRight: this.isOccupied(centerX + 1, centerY + 1),
    };
    const occupiedCount = Object.values(corners).filter(Boolean).length;
    if (occupiedCount < 3) return null;

    const frontCorners: Record<Rotation, readonly boolean[]> = {
      0: [corners.topLeft, corners.topRight],
      1: [corners.topRight, corners.bottomRight],
      2: [corners.bottomLeft, corners.bottomRight],
      3: [corners.topLeft, corners.bottomLeft],
    };
    const front = frontCorners[piece.rotation];
    return (front[0] && front[1]) || this.lastKickIndex === 4 ? 'full' : 'mini';
  }

  private isOccupied(x: number, y: number): boolean {
    if (x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT) return true;
    return this.board[y]?.[x] != null;
  }

  private awardPoints(pieceType: PieceType, lines: number, spin: SpinType | null): void {
    if (lines === 0 && spin === null) {
      this.combo = -1;
      return;
    }

    let base = 0;
    if (spin === 'full') base = lines === 0 ? 400 : T_SPIN_SCORES[lines] ?? 0;
    else if (spin === 'mini') base = lines === 0 ? 100 : MINI_T_SPIN_SCORES[lines] ?? 0;
    else base = LINE_SCORES[lines] ?? 0;

    const difficultClear = lines === 4 || spin !== null;
    const usedBackToBack = lines > 0 && difficultClear && this.backToBack;
    if (usedBackToBack) base = Math.floor(base * 1.5);

    let points = base * this.level;
    let perfectClear = false;

    if (lines > 0) {
      this.combo += 1;
      if (this.combo > 0) points += 50 * this.combo * this.level;
      perfectClear = this.board.every((row) => row.every((cell) => cell === null));
      if (perfectClear) points += (PERFECT_CLEAR_SCORES[lines] ?? 0) * this.level;

      this.lines += lines;
      const nextLevel = Math.floor(this.lines / 10) + 1;
      if (nextLevel !== this.level) {
        this.level = nextLevel;
        this.onEvent?.({ type: 'level', level: this.level });
      }
      this.backToBack = difficultClear;
    } else {
      this.combo = -1;
    }

    this.score += points;
    const spinLabel = spin === 'full' ? 'T-SPIN ' : spin === 'mini' ? 'MINI T-SPIN ' : '';
    const label = `${usedBackToBack ? 'BACK-TO-BACK ' : ''}${spinLabel}${LINE_NAMES[lines] ?? ''}`.trim();
    this.onEvent?.({ type: 'clear', lines, points, spin, backToBack: usedBackToBack, perfectClear, label });
  }

  private endGame(): void {
    this.status = 'gameover';
    this.softDropping = false;
    this.onEvent?.({ type: 'gameover', score: this.score });
  }
}
