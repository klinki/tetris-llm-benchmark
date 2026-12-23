import {
  cellsFor,
  clonePiece,
  createPiece,
  kicksFor,
  nextRotation,
  PIECE_TYPES,
  type Cell,
  type Piece,
  type PieceType,
  type RotationDirection,
} from './pieces.js';

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;
export const HIDDEN_ROWS = 2;
export const TOTAL_ROWS = BOARD_HEIGHT + HIDDEN_ROWS;
export const NEXT_QUEUE_SIZE = 5;
export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;

export type Board = Cell[][];
export type { Cell, Piece, PieceType } from './pieces.js';

export interface GameEvent {
  id: number;
  kind: 'clear' | 'gameover';
  text: string;
}

export interface GameSnapshot {
  board: Board;
  active: Piece | null;
  next: PieceType[];
  hold: PieceType | null;
  canHold: boolean;
  score: number;
  lines: number;
  level: number;
  combo: number;
  backToBack: boolean;
  gameOver: boolean;
  paused: boolean;
  elapsed: number;
}

/** Guideline gravity in milliseconds per row, indexed by level - 1. */
const GRAVITY_TABLE = [
  1000, 793, 618, 473, 355, 262, 190, 135, 94, 64,
  43, 28, 18, 11, 7, 5, 4, 3, 2, 1,
];

export function gravityForLevel(level: number): number {
  const index = Math.max(0, Math.min(GRAVITY_TABLE.length - 1, Math.floor(level) - 1));
  return GRAVITY_TABLE[index];
}

export function createEmptyBoard(): Board {
  return Array.from({ length: TOTAL_ROWS }, () => Array<Cell>(BOARD_WIDTH).fill(null));
}

/** A Fisher–Yates shuffled 7-bag. Every group of seven contains every piece once. */
export class SevenBag {
  private bag: PieceType[] = [];

  public constructor(private readonly random: () => number = Math.random) {}

  public reset(): void {
    this.bag = [];
  }

  private refill(): void {
    this.bag = [...PIECE_TYPES];
    for (let index = this.bag.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.min(index, Math.max(0, Math.floor(this.random() * (index + 1))));
      [this.bag[index], this.bag[randomIndex]] = [this.bag[randomIndex], this.bag[index]];
    }
  }

  public take(): PieceType {
    if (this.bag.length === 0) this.refill();
    return this.bag.pop()!;
  }

  public next(): PieceType {
    return this.take();
  }
}

export type TSpinKind = 'mini' | 'full' | null;

/**
 * Return the base Guideline score for a clear. Combo and drop points are
 * intentionally handled by TetrisGame, which knows the current session.
 */
export function scoreForClear(
  lines: number,
  level: number,
  tSpin: TSpinKind = null,
  backToBack = false,
): number {
  let base: number;
  if (tSpin) {
    const fullScores = [400, 800, 1200, 1600];
    const miniScores = [100, 200, 400, 400];
    base = (tSpin === 'full' ? fullScores : miniScores)[Math.max(0, Math.min(3, lines))];
  } else {
    base = [0, 100, 300, 500, 800][Math.max(0, Math.min(4, lines))];
  }

  const difficult = lines === 4 || (tSpin !== null && lines > 0);
  return Math.floor(base * (difficult && backToBack ? 1.5 : 1)) * Math.max(1, level);
}

export class TetrisGame {
  public board: Board = createEmptyBoard();
  public active: Piece | null = null;
  public queue: PieceType[] = [];
  public held: PieceType | null = null;
  public canHold = true;
  public score = 0;
  public lines = 0;
  public level = 1;
  public combo = -1;
  public backToBack = false;
  public gameOver = false;
  public paused = false;
  public elapsed = 0;
  public lastEvent: GameEvent | null = null;

  private readonly bag: SevenBag;
  private gravityAccumulator = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private softDropping = false;
  private lastAction: 'move' | 'rotate' | 'drop' | null = null;
  private lastKickIndex = 0;
  private eventId = 0;

  public constructor(random: () => number = Math.random) {
    this.bag = new SevenBag(random);
    this.reset();
  }

  public reset(): void {
    this.board = createEmptyBoard();
    this.active = null;
    this.queue = [];
    this.held = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.paused = false;
    this.elapsed = 0;
    this.lastEvent = null;
    this.eventId = 0;
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.softDropping = false;
    this.lastAction = null;
    this.lastKickIndex = 0;
    this.bag.reset();
    this.fillQueue();
    this.spawnNext();
  }

  public restart(): void {
    this.reset();
  }

  public get next(): PieceType[] {
    return this.queue;
  }

  public get nextQueue(): PieceType[] {
    return this.queue;
  }

  public get hold(): PieceType | null {
    return this.held;
  }

  public get current(): Piece | null {
    return this.active;
  }

  public get isGameOver(): boolean {
    return this.gameOver;
  }

  public get ghost(): Piece | null {
    return this.getGhostPiece();
  }

  public get lockDelayRemaining(): number {
    return Math.max(0, LOCK_DELAY - this.lockTimer);
  }

  private fillQueue(): void {
    while (this.queue.length < NEXT_QUEUE_SIZE) this.queue.push(this.bag.take());
  }

  private spawnNext(): void {
    if (this.gameOver) return;
    this.fillQueue();
    const type = this.queue.shift();
    if (!type) return;
    this.fillQueue();
    this.spawnPiece(type);
    this.canHold = true;
  }

  private spawnPiece(type: PieceType): void {
    this.active = createPiece(type);
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastAction = null;
    this.lastKickIndex = 0;
    if (this.collides(this.active)) {
      this.gameOver = true;
      this.emit('gameover', 'GAME OVER');
    }
  }

  public collides(piece: Piece): boolean {
    return cellsFor(piece).some(({ x, y }) => {
      if (x < 0 || x >= BOARD_WIDTH || y >= TOTAL_ROWS) return true;
      return y >= 0 && this.board[y][x] !== null;
    });
  }

  public isGrounded(): boolean {
    if (!this.active) return false;
    return this.collides({ ...this.active, y: this.active.y + 1 });
  }

  public getGhostPiece(): Piece | null {
    if (!this.active) return null;
    const ghost = clonePiece(this.active);
    while (!this.collides({ ...ghost, y: ghost.y + 1 })) ghost.y += 1;
    return ghost;
  }

  public getVisibleBoard(): Board {
    return this.board.slice(HIDDEN_ROWS).map((row) => [...row]);
  }

  private resetLockDelayAfterAction(wasGrounded: boolean): void {
    if (wasGrounded && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets += 1;
    }
  }

  /** Move by a horizontal offset, or by an optional vertical offset for tests/tools. */
  public move(dx: number, dy = 0): boolean {
    if (!this.active || this.gameOver || this.paused) return false;
    const wasGrounded = this.isGrounded();
    const candidate = { ...this.active, x: this.active.x + dx, y: this.active.y + dy };
    if (this.collides(candidate)) return false;

    this.active = candidate;
    if (dy > 0) {
      this.lockTimer = 0;
      this.lockResets = 0;
      if (this.lastAction !== 'rotate') this.lastAction = 'drop';
    } else {
      if (dx !== 0) this.lastAction = 'move';
      this.resetLockDelayAfterAction(wasGrounded);
    }
    return true;
  }

  public moveLeft(): boolean {
    return this.move(-1);
  }

  public moveRight(): boolean {
    return this.move(1);
  }

  public softDrop(): boolean {
    if (this.move(0, 1)) {
      this.score += 1;
      return true;
    }
    return false;
  }

  public setSoftDrop(enabled: boolean): void {
    this.softDropping = enabled;
  }

  private descend(): boolean {
    return this.move(0, 1);
  }

  public rotate(direction: RotationDirection): boolean {
    if (!this.active || this.gameOver || this.paused) return false;
    const from = this.active.rotation;
    const to = nextRotation(from, direction);
    const wasGrounded = this.isGrounded();
    const kicks = kicksFor(this.active.type, from, to);

    for (let index = 0; index < kicks.length; index += 1) {
      const [kickX, kickY] = kicks[index];
      const candidate: Piece = {
        ...this.active,
        rotation: to,
        x: this.active.x + kickX,
        y: this.active.y + kickY,
      };
      if (!this.collides(candidate)) {
        this.active = candidate;
        this.lastAction = 'rotate';
        this.lastKickIndex = index;
        this.resetLockDelayAfterAction(wasGrounded);
        return true;
      }
    }
    return false;
  }

  public rotateClockwise(): boolean {
    return this.rotate(1);
  }

  public rotateCounterClockwise(): boolean {
    return this.rotate(-1);
  }

  public hardDrop(): number {
    if (!this.active || this.gameOver || this.paused) return 0;
    let distance = 0;
    while (!this.collides({ ...this.active, y: this.active.y + 1 })) {
      this.active.y += 1;
      distance += 1;
    }
    this.score += distance * 2;
    // A hard drop does not erase a just-completed T-spin rotation.
    if (this.lastAction !== 'rotate') this.lastAction = 'drop';
    this.lockPiece();
    return distance;
  }

  public drop(): number {
    return this.hardDrop();
  }

  public holdPiece(): boolean {
    if (!this.active || this.gameOver || this.paused || !this.canHold) return false;
    const outgoing = this.active.type;
    if (this.held === null) {
      this.held = outgoing;
      this.spawnNext();
    } else {
      const incoming = this.held;
      this.held = outgoing;
      this.spawnPiece(incoming);
    }
    this.canHold = false;
    return true;
  }

  public togglePause(): boolean {
    if (this.gameOver) return this.paused;
    this.paused = !this.paused;
    this.softDropping = false;
    return this.paused;
  }

  public pause(): void {
    if (!this.gameOver) this.paused = true;
    this.softDropping = false;
  }

  public resume(): void {
    if (!this.gameOver) this.paused = false;
  }

  /** Advance gravity, lock delay, and the session clock by milliseconds. */
  public update(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0 || this.gameOver || this.paused || !this.active) return;
    this.elapsed += deltaMs;
    this.gravityAccumulator += deltaMs;

    while (this.active && !this.gameOver) {
      const normalGravity = gravityForLevel(this.level);
      const interval = this.softDropping ? Math.min(50, normalGravity / 20) : normalGravity;
      if (this.gravityAccumulator < interval) break;
      this.gravityAccumulator -= interval;
      if (this.isGrounded()) break;
      this.descend();
      if (this.softDropping) this.score += 1;
    }

    if (!this.active || this.gameOver) return;
    if (this.isGrounded()) {
      this.lockTimer += deltaMs;
      if (this.lockTimer >= LOCK_DELAY) {
        this.lockPiece();
        this.gravityAccumulator = 0;
      }
    } else {
      this.lockTimer = 0;
    }
  }

  public tick(deltaMs: number): void {
    this.update(deltaMs);
  }

  private occupiedForTSpin(x: number, y: number): boolean {
    if (x < 0 || x >= BOARD_WIDTH || y >= TOTAL_ROWS || y < 0) return true;
    return this.board[y][x] !== null;
  }

  private detectTSpin(piece: Piece): TSpinKind {
    if (piece.type !== 'T' || this.lastAction !== 'rotate') return null;
    const centerX = piece.x + 1;
    const centerY = piece.y + 1;
    const corners = [
      this.occupiedForTSpin(centerX - 1, centerY - 1),
      this.occupiedForTSpin(centerX + 1, centerY - 1),
      this.occupiedForTSpin(centerX + 1, centerY + 1),
      this.occupiedForTSpin(centerX - 1, centerY + 1),
    ];
    if (corners.filter(Boolean).length < 3) return null;

    // The two corners in front of the T determine full vs mini spins.
    const frontCorners: Record<number, [number, number]> = {
      0: [0, 1],
      1: [1, 2],
      2: [2, 3],
      3: [3, 0],
    };
    const [frontA, frontB] = frontCorners[piece.rotation];
    const full = (corners[frontA] && corners[frontB]) || this.lastKickIndex === 4;
    return full ? 'full' : 'mini';
  }

  public clearLines(): number {
    const remaining = this.board.filter((row) => row.some((cell) => cell === null));
    const cleared = TOTAL_ROWS - remaining.length;
    while (remaining.length < TOTAL_ROWS) remaining.unshift(Array<Cell>(BOARD_WIDTH).fill(null));
    this.board = remaining;
    return cleared;
  }

  /** Lock the active piece, score it, clear lines, and spawn the next piece. */
  public lockPiece(): number {
    if (!this.active || this.gameOver) return 0;
    const piece = clonePiece(this.active);
    const tSpin = this.detectTSpin(piece);
    const pieceCells = cellsFor(piece);
    // Guideline lock-out applies when the entire piece locks above the skyline;
    // a partially visible piece may still be followed by a valid spawn.
    const lockedAboveVisibleField = pieceCells.every(({ y }) => y < HIDDEN_ROWS);

    for (const { x, y } of pieceCells) {
      if (y >= 0 && y < TOTAL_ROWS && x >= 0 && x < BOARD_WIDTH) this.board[y][x] = piece.type;
    }

    const cleared = this.clearLines();
    const oldLevel = this.level;
    const difficult = cleared === 4 || (tSpin !== null && cleared > 0);
    const basePoints = scoreForClear(cleared, oldLevel, tSpin, this.backToBack);
    let points = basePoints;

    if (cleared > 0) {
      this.combo += 1;
      if (this.combo > 0) points += 50 * this.combo * oldLevel;
      this.backToBack = difficult;
    } else {
      this.combo = -1;
    }
    this.score += points;
    this.lines += cleared;
    this.level = Math.floor(this.lines / 10) + 1;
    this.active = null;
    this.canHold = true;

    if (cleared > 0 || tSpin) {
      const clearNames = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];
      const spinName = tSpin ? `T-SPIN${tSpin === 'mini' ? ' MINI' : ''}` : '';
      const clearName = cleared > 0 ? clearNames[cleared] : '';
      const b2bPrefix = difficult && this.backToBack && basePoints > scoreForClear(cleared, oldLevel, tSpin, false)
        ? 'B2B '
        : '';
      this.emit('clear', `${b2bPrefix}${[spinName, clearName].filter(Boolean).join(' ')}  +${points}`);
    }

    if (lockedAboveVisibleField) {
      this.gameOver = true;
      this.emit('gameover', 'GAME OVER');
      return cleared;
    }

    this.spawnNext();
    return cleared;
  }

  public getState(): GameSnapshot {
    return {
      board: this.board.map((row) => [...row]),
      active: this.active ? clonePiece(this.active) : null,
      next: [...this.queue],
      hold: this.held,
      canHold: this.canHold,
      score: this.score,
      lines: this.lines,
      level: this.level,
      combo: this.combo,
      backToBack: this.backToBack,
      gameOver: this.gameOver,
      paused: this.paused,
      elapsed: this.elapsed,
    };
  }

  private emit(kind: GameEvent['kind'], text: string): void {
    this.eventId += 1;
    this.lastEvent = { id: this.eventId, kind, text };
  }
}

export default TetrisGame;
