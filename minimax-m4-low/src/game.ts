import { Board } from './board.js';
import {
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_PREVIEW,
  SPAWN_ROW,
} from './constants.js';
import {
  SPAWN_X,
  cellsFor,
  kicksFor,
  rotateClockwise,
  rotateCounterClockwise,
  type PieceType,
  type Rotation,
} from './pieces.js';
import { BagRandomizer, type RandomFn } from './randomizer.js';
import { gravityIntervalMs, scoreForClear, type TSpin } from './scoring.js';

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  /** Left edge of the piece's bounding box. */
  x: number;
  /** Top edge of the piece's bounding box. */
  y: number;
}

/** Emitted every time a piece locks, so the UI can show what happened. */
export interface LockEvent {
  lines: number;
  tSpin: TSpin;
  points: number;
  combo: number;
  backToBack: boolean;
  allClear: boolean;
}

/** Corner indices of a T piece's 3x3 box, clockwise from the top left. */
const T_CORNERS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
];

/** Which two corners face the direction a T piece points at, per rotation. */
const T_FRONT_CORNERS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
];

/** Soft drop is 20x gravity, but never faster than one cell per frame. */
const SOFT_DROP_FACTOR = 20;

/**
 * Headless Tetris game state: rules, timing and scoring. It has no DOM
 * dependencies, so it can be driven by the browser UI or by tests.
 */
export class Game {
  readonly board = new Board();

  /** The falling piece, or null once the game is over. */
  active: ActivePiece | null = null;

  /** Piece type parked with the hold key. */
  hold: PieceType | null = null;

  /** Upcoming pieces, most recent first. */
  queue: PieceType[] = [];

  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  over = false;

  /** Set while the down key is held. */
  softDropping = false;

  /** Optional hook called after each lock. */
  onLock: ((event: LockEvent) => void) | null = null;

  private readonly randomizer: BagRandomizer;
  private canHold = true;
  private gravityTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lowestY = 0;
  private lastActionWasRotation = false;
  private lastKickIndex = 0;

  constructor(random: RandomFn = Math.random) {
    this.randomizer = new BagRandomizer(random);
    this.reset();
  }

  /** Starts a fresh game. */
  reset(): void {
    this.board.cells.fill(0);
    this.hold = null;
    this.queue = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.over = false;
    this.softDropping = false;
    this.canHold = true;
    this.fillQueue();
    this.spawn();
  }

  // --- player actions -------------------------------------------------------

  /** Moves the active piece sideways. Returns false when blocked. */
  move(dx: -1 | 1): boolean {
    if (!this.canAct()) return false;
    const piece = this.active as ActivePiece;
    if (!this.fits(piece.type, piece.rotation, piece.x + dx, piece.y)) return false;
    piece.x += dx;
    this.lastActionWasRotation = false;
    this.registerMove();
    return true;
  }

  /** Rotates the active piece with SRS wall kicks. Returns false if no kick fits. */
  rotate(direction: 1 | -1): boolean {
    if (!this.canAct()) return false;
    const piece = this.active as ActivePiece;
    const target = direction === 1 ? rotateClockwise(piece.rotation) : rotateCounterClockwise(piece.rotation);
    const kicks = kicksFor(piece.type, piece.rotation, target);
    for (let i = 0; i < kicks.length; i++) {
      const [kx, ky] = kicks[i];
      if (this.fits(piece.type, target, piece.x + kx, piece.y + ky)) {
        piece.rotation = target;
        piece.x += kx;
        piece.y += ky;
        this.lastActionWasRotation = true;
        this.lastKickIndex = i;
        this.registerMove();
        return true;
      }
    }
    return false;
  }

  /** Drops the active piece to the ghost position and locks it. */
  hardDrop(): void {
    if (!this.canAct()) return;
    const piece = this.active as ActivePiece;
    let dropped = 0;
    while (this.fits(piece.type, piece.rotation, piece.x, piece.y + 1)) {
      piece.y++;
      dropped++;
    }
    this.score += dropped * 2;
    this.lastActionWasRotation = false;
    this.lock();
  }

  /** Swaps the active piece with the held one. Allowed once per piece. */
  holdPiece(): boolean {
    if (!this.canAct() || !this.canHold) return false;
    const current = (this.active as ActivePiece).type;
    const swapped = this.hold;
    this.hold = current;
    this.canHold = false;
    this.spawn(swapped ?? undefined);
    return true;
  }

  // --- time ----------------------------------------------------------------

  /** Advances gravity, soft drop and the lock delay by `deltaMs`. */
  update(deltaMs: number): void {
    if (!this.canAct()) return;

    const interval = this.softDropping
      ? Math.max(gravityIntervalMs(this.level) / SOFT_DROP_FACTOR, 16)
      : gravityIntervalMs(this.level);

    this.gravityTimer += deltaMs;
    while (this.gravityTimer >= interval) {
      this.gravityTimer -= interval;
      if (this.stepDown()) {
        if (this.softDropping) this.score += 1;
      } else {
        // Resting on a surface: the lock delay takes over from here.
        this.gravityTimer = 0;
        break;
      }
    }

    if (this.isGrounded()) {
      this.lockTimer += deltaMs;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lock();
    } else {
      this.lockTimer = 0;
    }
  }

  // --- queries -------------------------------------------------------------

  /** True when the active piece can no longer move down. */
  isGrounded(): boolean {
    if (!this.active) return false;
    const { type, rotation, x, y } = this.active;
    return !this.fits(type, rotation, x, y + 1);
  }

  /** Row of the piece's bounding box when dropped straight down. */
  ghostY(): number {
    if (!this.active) return 0;
    const { type, rotation, x, y } = this.active;
    let ghost = y;
    while (this.fits(type, rotation, x, ghost + 1)) ghost++;
    return ghost;
  }

  /** Board coordinates of the active piece's cells. */
  activeCells(): Array<[number, number]> {
    if (!this.active) return [];
    const { type, rotation, x, y } = this.active;
    return cellsFor(type, rotation).map(([cx, cy]) => [x + cx, y + cy]);
  }

  /** True when the piece would fit on the board at the given position. */
  fits(type: PieceType, rotation: Rotation, x: number, y: number): boolean {
    for (const [cx, cy] of cellsFor(type, rotation)) {
      if (this.board.isBlocked(x + cx, y + cy)) return false;
    }
    return true;
  }

  // --- internals -----------------------------------------------------------

  private canAct(): boolean {
    return !this.over && this.active !== null;
  }

  private fillQueue(): void {
    while (this.queue.length <= NEXT_PREVIEW) this.queue.push(this.randomizer.next());
  }

  /** Brings in the next piece. Tops out when the spawn position is blocked. */
  private spawn(type?: PieceType): void {
    if (type === undefined) type = this.queue.shift() as PieceType;
    this.fillQueue();

    const piece: ActivePiece = { type, rotation: 0, x: SPAWN_X[type], y: SPAWN_ROW };
    this.active = piece;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lowestY = piece.y;
    this.lastActionWasRotation = false;
    this.lastKickIndex = 0;

    if (!this.fits(piece.type, piece.rotation, piece.x, piece.y)) {
      this.over = true;
      return;
    }
    // Guideline: a freshly spawned piece drops one row when that row is free.
    if (this.fits(piece.type, piece.rotation, piece.x, piece.y + 1)) {
      piece.y++;
      this.lowestY = piece.y;
    }
  }

  private stepDown(): boolean {
    const piece = this.active as ActivePiece;
    if (!this.fits(piece.type, piece.rotation, piece.x, piece.y + 1)) return false;
    piece.y++;
    if (piece.y > this.lowestY) {
      // Reaching a new lowest row refreshes the lock delay budget.
      this.lowestY = piece.y;
      this.lockResets = 0;
      this.lockTimer = 0;
    }
    this.lastActionWasRotation = false;
    return true;
  }

  /** Applies lock delay bookkeeping after a successful move or rotation. */
  private registerMove(): void {
    const piece = this.active as ActivePiece;
    if (piece.y > this.lowestY) {
      this.lowestY = piece.y;
      this.lockResets = 0;
      this.lockTimer = 0;
    } else if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private lock(): void {
    const piece = this.active as ActivePiece;
    const tSpin = this.detectTSpin(piece);
    this.board.place(this.activeCells(), piece.type);
    this.active = null;

    const lines = this.board.clearFullRows();
    const allClear = lines > 0 && this.board.isEmpty();
    this.combo = lines > 0 ? this.combo + 1 : -1;

    const result = scoreForClear({
      lines,
      tSpin,
      level: this.level,
      combo: this.combo,
      backToBack: this.backToBack,
      allClear,
    });

    this.score += result.points;
    const backToBack = result.backToBack && lines > 0;
    this.backToBack = result.backToBack;
    this.lines += lines;
    this.level = 1 + Math.floor(this.lines / 10);
    this.canHold = true;

    this.onLock?.({ lines, tSpin, points: result.points, combo: this.combo, backToBack, allClear });
    this.spawn();
  }

  /** 3-corner T-spin detection; walls and the floor count as filled corners. */
  private detectTSpin(piece: ActivePiece): TSpin {
    if (piece.type !== 'T' || !this.lastActionWasRotation) return 'none';

    const filled = T_CORNERS.map(([cx, cy]) => this.board.isBlocked(piece.x + cx, piece.y + cy));
    const total = filled.filter(Boolean).length;
    if (total < 3) return 'none';

    const front = T_FRONT_CORNERS[piece.rotation];
    const frontFilled = front.filter((index) => filled[index]).length;
    // The last kick test is only reachable in tight T-spin slots.
    return frontFilled === 2 || this.lastKickIndex === 4 ? 'full' : 'mini';
  }
}
