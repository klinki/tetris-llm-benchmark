import {
  clearLines,
  collides,
  createBoard,
  isBoardEmpty,
  placePiece,
  COLS,
  ROWS,
  type Board,
} from './board.js';
import {
  getKicks,
  getPieceCells,
  PIECE_TYPES,
  type PieceType,
  type Rotation,
} from './pieces.js';

export const NEXT_QUEUE_SIZE = 5;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SPAWN_X = 3;
export const SPAWN_Y = 0;

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export type GameState = 'playing' | 'paused' | 'gameover';
export type GameOverReason = 'blocked' | null;
export type TSpin = 'none' | 'mini' | 'full';

export interface GameOptions {
  /** Optional random source in [0, 1), useful for deterministic tests. */
  rng?: () => number;
}

/** Fisher-Yates 7-bag randomizer: every group of seven pieces contains each tetromino once. */
export class SevenBag {
  private bag: PieceType[] = [];

  constructor(private readonly rng: () => number = Math.random) {}

  reset(): void {
    this.bag = [];
  }

  next(): PieceType {
    if (this.bag.length === 0) this.refill();
    return this.bag.pop() as PieceType;
  }

  private refill(): void {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.min(i, Math.floor(this.rng() * (i + 1)));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.bag = bag;
  }
}

/** Guideline gravity: seconds per row as a function of level. */
export function gravityInterval(level: number): number {
  const l = Math.max(1, Math.floor(level));
  const seconds = Math.pow(Math.max(0.001, 0.8 - (l - 1) * 0.007), l - 1);
  return Math.max(0.0005, seconds) * 1000;
}

export class Game {
  board: Board = createBoard();
  current: ActivePiece | null = null;
  hold: PieceType | null = null;
  canHold = true;
  queue: PieceType[] = [];
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  state: GameState = 'playing';
  gameOverReason: GameOverReason = null;

  /** True when the last successful manipulation of the active piece was a rotation. */
  private lastMoveWasRotation = false;
  private lastKickIndex = 0;
  private gravityAccumulator = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private readonly rng: () => number;
  private readonly bag: SevenBag;

  constructor(options: GameOptions = {}) {
    this.rng = options.rng ?? Math.random;
    this.bag = new SevenBag(this.rng);
    this.restart();
  }

  restart(): void {
    this.board = createBoard();
    this.current = null;
    this.hold = null;
    this.canHold = true;
    this.queue = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.state = 'playing';
    this.gameOverReason = null;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.bag.reset();
    this.fillQueue();
    this.spawnNext();
  }

  togglePause(): void {
    if (this.state === 'playing') {
      this.state = 'paused';
    } else if (this.state === 'paused') {
      this.state = 'playing';
    }
  }

  /** Advances gravity and lock delay by dt milliseconds. */
  update(dt: number): void {
    if (this.state !== 'playing' || !this.current || dt <= 0) return;

    const interval = gravityInterval(this.level);
    this.gravityAccumulator += dt;
    while (this.gravityAccumulator >= interval) {
      if (!this.stepDown(false)) break;
      this.gravityAccumulator -= interval;
    }
    if (this.gravityAccumulator > interval) this.gravityAccumulator = interval;

    if (!this.current) return;
    if (this.isGrounded()) {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY_MS) {
        this.lockPiece();
      }
    }
  }

  moveLeft(): boolean {
    return this.tryMove(-1);
  }

  moveRight(): boolean {
    return this.tryMove(1);
  }

  rotateClockwise(): boolean {
    return this.tryRotate(1);
  }

  rotateCounterClockwise(): boolean {
    return this.tryRotate(-1);
  }

  /** Soft drop one row. Award one point per cell moved. */
  softDrop(): boolean {
    if (this.state !== 'playing' || !this.current) return false;
    return this.stepDown(true);
  }

  /** Drops the piece to its ghost position and locks it immediately. */
  hardDrop(): number {
    if (this.state !== 'playing' || !this.current) return 0;
    const targetY = this.ghostY();
    if (targetY === null) return 0;
    const distance = targetY - this.current.y;
    this.current.y = targetY;
    this.score += distance * 2;
    // Keep the rotation flag: rotate-then-hard-drop is a valid T-spin setup.
    this.lockPiece();
    return distance;
  }

  /** Holds the active piece, or swaps it with the held piece. Once per piece. */
  holdPiece(): boolean {
    if (this.state !== 'playing' || !this.current || !this.canHold) return false;

    const outgoing = this.current.type;
    if (this.hold === null) {
      this.hold = outgoing;
      this.current = null;
      this.spawnNext(false);
    } else {
      const incoming = this.hold;
      this.hold = outgoing;
      this.current = null;
      this.spawnPiece(incoming, false);
    }
    this.canHold = false;
    return true;
  }

  /** Vertical position the current piece would reach by hard dropping. */
  ghostY(): number | null {
    if (!this.current) return null;
    const { type, rotation, x, y } = this.current;
    let gy = y;
    while (!collides(this.board, type, rotation, x, gy + 1)) {
      gy++;
    }
    return gy;
  }

  getGhostPiece(): ActivePiece | null {
    if (!this.current) return null;
    return { ...this.current, y: this.ghostY() as number };
  }

  isGrounded(): boolean {
    const p = this.current;
    if (!p) return false;
    return collides(this.board, p.type, p.rotation, p.x, p.y + 1);
  }

  private tryMove(dx: -1 | 1): boolean {
    const p = this.current;
    if (this.state !== 'playing' || !p) return false;
    const nx = p.x + dx;
    if (collides(this.board, p.type, p.rotation, nx, p.y)) return false;
    p.x = nx;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    if (this.isGrounded()) this.resetLockDelay();
    return true;
  }

  private tryRotate(direction: 1 | -1): boolean {
    const p = this.current;
    if (this.state !== 'playing' || !p) return false;
    const from = p.rotation;
    const to = ((from + direction + 4) % 4) as Rotation;
    const kicks = getKicks(p.type, from, to);

    for (let i = 0; i < kicks.length; i++) {
      const [dx, dy] = kicks[i];
      const nx = p.x + dx;
      const ny = p.y + dy;
      if (!collides(this.board, p.type, to, nx, ny)) {
        p.rotation = to;
        p.x = nx;
        p.y = ny;
        this.lastMoveWasRotation = true;
        this.lastKickIndex = i;
        if (this.isGrounded()) this.resetLockDelay();
        return true;
      }
    }
    return false;
  }

  private stepDown(playerInitiated: boolean): boolean {
    const p = this.current;
    if (!p) return false;
    if (collides(this.board, p.type, p.rotation, p.x, p.y + 1)) return false;
    p.y++;
    if (playerInitiated) this.score += 1;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    return true;
  }

  private resetLockDelay(): void {
    if (this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private fillQueue(): void {
    while (this.queue.length < NEXT_QUEUE_SIZE) {
      this.queue.push(this.bag.next());
    }
  }

  private spawnNext(resetHold = true): void {
    const type = this.queue.shift() as PieceType;
    this.fillQueue();
    this.spawnPiece(type, resetHold);
  }

  private spawnPiece(type: PieceType, resetHold: boolean): boolean {
    this.current = {
      type,
      rotation: 0,
      x: SPAWN_X,
      y: SPAWN_Y,
    };
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    if (resetHold) this.canHold = true;

    // Block out: the spawn position is occupied -> top out.
    if (collides(this.board, type, 0, SPAWN_X, SPAWN_Y)) {
      this.current = null;
      this.state = 'gameover';
      this.gameOverReason = 'blocked';
      return false;
    }
    return true;
  }

  private lockPiece(): void {
    const p = this.current;
    if (!p) return;
    const tSpin = this.detectTSpin();
    const cells = getPieceCells(p.type, p.rotation, p.x, p.y);

    placePiece(this.board, p.type, p.rotation, p.x, p.y);
    const cleared = clearLines(this.board);
    this.applyScore(cleared, tSpin);

    // Lock out: a piece locked entirely above the visible playfield.
    if (cells.every((cell) => cell.y < 0)) {
      this.current = null;
      this.state = 'gameover';
      this.gameOverReason = 'blocked';
      return;
    }

    this.current = null;
    this.spawnNext();
  }

  private applyScore(cleared: number, tSpin: TSpin): void {
    if (cleared === 0) {
      this.combo = -1;
      return;
    }

    const levelAtClear = this.level;
    let base: number;

    if (tSpin === 'full') {
      base = [0, 800, 1200, 1600][cleared] ?? 1600;
    } else if (tSpin === 'mini') {
      base = [0, 200, 400, 600][cleared] ?? 400;
    } else {
      base = [0, 100, 300, 500, 800][cleared] ?? 800;
    }

    const difficult = cleared === 4 || tSpin !== 'none';
    if (difficult && this.backToBack) {
      base = Math.floor(base * 1.5);
    }

    this.combo++;
    if (this.combo > 0) {
      base += 50 * this.combo;
    }

    let points = base * levelAtClear;

    if (isBoardEmpty(this.board)) {
      const perfectClear = [0, 800, 1200, 1800, 2000][cleared] ?? 2000;
      points += perfectClear * levelAtClear;
    }

    this.score += points;
    this.lines += cleared;
    this.backToBack = difficult;
    this.level = Math.floor(this.lines / 10) + 1;
  }

  private isOccupied(x: number, y: number): boolean {
    if (x < 0 || x >= COLS || y >= ROWS) return true;
    if (y < 0) return false;
    return this.board[y][x] !== null;
  }

  private detectTSpin(): TSpin {
    const p = this.current;
    if (!p || p.type !== 'T' || !this.lastMoveWasRotation) return 'none';

    const cx = p.x + 1;
    const cy = p.y + 1;
    // Corners in order: top-left, top-right, bottom-right, bottom-left.
    const corners = [
      this.isOccupied(cx - 1, cy - 1),
      this.isOccupied(cx + 1, cy - 1),
      this.isOccupied(cx + 1, cy + 1),
      this.isOccupied(cx - 1, cy + 1),
    ];
    if (corners.filter(Boolean).length < 3) return 'none';

    const frontCorners: Record<Rotation, [number, number]> = {
      0: [0, 1], // T points up
      1: [1, 2], // T points right
      2: [2, 3], // T points down
      3: [3, 0], // T points left
    };
    const [a, b] = frontCorners[p.rotation];
    if (corners[a] && corners[b]) return 'full';
    // The final SRS kick upgrades a mini T-spin to a full T-spin.
    if (this.lastKickIndex === 4) return 'full';
    return 'mini';
  }
}
