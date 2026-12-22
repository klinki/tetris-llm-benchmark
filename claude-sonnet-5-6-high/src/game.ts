import { Bag } from './bag.js';
import { Board, type Piece } from './board.js';
import {
  COLUMNS,
  HIDDEN_ROWS,
  LINES_PER_LEVEL,
  LOCK_DELAY,
  MAX_LOCK_RESETS,
  PREVIEW_COUNT,
  SOFT_DROP_FACTOR,
  gravityInterval,
} from './config.js';
import { boxSize, cellsOf, kicksFor, type PieceType, type Rotation } from './pieces.js';
import { scoreLock, type TSpin } from './scoring.js';

/** Corners of the T piece's box, clockwise from top-left. */
const T_CORNERS = [[0, 0], [2, 0], [2, 2], [0, 2]] as const;

/**
 * The complete game state and rules. It knows nothing about the DOM: callers
 * send actions, advance time with `update` and read the public fields.
 */
export class Game {
  readonly board = new Board();
  active!: Piece;
  held: PieceType | null = null;
  canHold = true;
  score = 0;
  lines = 0;
  over = false;
  /** Text describing the latest notable lock. */
  message = '';
  /** Increases whenever something visible changes. */
  version = 0;

  private bag: Bag;
  private combo = -1;
  private backToBack = false;
  private softDropping = false;
  private gravityTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private landed = false;
  private lowestY = 0;
  /** Index of the wall kick used if the last successful move was a rotation, else null. */
  private lastKick: number | null = null;

  constructor(private readonly random: () => number = Math.random) {
    this.bag = new Bag(random);
    this.spawn(this.bag.next());
  }

  get level(): number {
    return 1 + Math.floor(this.lines / LINES_PER_LEVEL);
  }

  get queue(): readonly PieceType[] {
    return this.bag.peek(PREVIEW_COUNT);
  }

  /** Row the active piece would reach if dropped now. */
  get ghostY(): number {
    const probe = { ...this.active };
    do probe.y++;
    while (this.board.fits(probe));
    return probe.y - 1;
  }

  restart(): void {
    this.board.clear();
    this.bag = new Bag(this.random);
    this.held = null;
    this.score = 0;
    this.lines = 0;
    this.combo = -1;
    this.backToBack = false;
    this.softDropping = false;
    this.over = false;
    this.message = '';
    this.spawn(this.bag.next());
  }

  update(elapsed: number): void {
    if (this.over) return;

    if (this.isGrounded()) {
      this.landed = true;
      this.gravityTimer = 0;
      this.lockTimer += elapsed;
      if (this.lockTimer >= LOCK_DELAY || this.lockResets >= MAX_LOCK_RESETS) this.lock();
      return;
    }

    const interval = this.dropInterval();
    this.gravityTimer += elapsed;
    while (this.gravityTimer >= interval && !this.isGrounded()) {
      this.gravityTimer -= interval;
      this.descend();
      if (this.softDropping) this.score += 1;
    }
  }

  move(dx: -1 | 1): boolean {
    return !this.over && this.tryShift({ ...this.active, x: this.active.x + dx }, null);
  }

  /** Rotates clockwise (1) or anticlockwise (-1), applying wall kicks. */
  rotate(direction: -1 | 1): boolean {
    if (this.over) return false;
    const { type, rotation, x, y } = this.active;
    const next = ((rotation + direction + 4) % 4) as Rotation;
    return kicksFor(type, rotation, next).some(([dx, dy], kick) =>
      this.tryShift({ type, rotation: next, x: x + dx, y: y + dy }, kick),
    );
  }

  setSoftDrop(active: boolean): void {
    if (active === this.softDropping) return;
    this.softDropping = active;
    // Pressing the key moves the piece on the very next update.
    this.gravityTimer = active ? this.dropInterval() : 0;
  }

  hardDrop(): void {
    if (this.over) return;
    const distance = this.ghostY - this.active.y;
    if (distance > 0) {
      this.active.y += distance;
      this.lastKick = null;
      this.score += 2 * distance;
    }
    this.lock();
  }

  /** Stores the active piece, swapping in the held one. Allowed once per drop. */
  hold(): void {
    if (this.over || !this.canHold) return;
    const incoming = this.held ?? this.bag.next();
    this.held = this.active.type;
    this.spawn(incoming);
    this.canHold = false;
  }

  private dropInterval(): number {
    const interval = gravityInterval(this.level);
    return this.softDropping ? interval / SOFT_DROP_FACTOR : interval;
  }

  private spawn(type: PieceType): void {
    this.active = {
      type,
      rotation: 0,
      x: Math.floor((COLUMNS - boxSize(type)) / 2),
      // Just above the visible field.
      y: HIDDEN_ROWS - (type === 'I' ? 1 : 2),
    };
    this.canHold = true;
    this.lowestY = this.active.y;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.landed = false;
    this.lastKick = null;
    this.gravityTimer = 0;
    this.version++;

    if (!this.board.fits(this.active)) {
      this.over = true;
    } else if (!this.isGrounded()) {
      this.descend();
    }
  }

  private isGrounded(): boolean {
    return !this.board.fits({ ...this.active, y: this.active.y + 1 });
  }

  private descend(): void {
    this.active.y++;
    this.lastKick = null;
    this.version++;
    if (this.active.y > this.lowestY) {
      this.lowestY = this.active.y;
      this.lockTimer = 0;
      this.lockResets = 0;
      this.landed = false;
    }
  }

  /** Applies a move or rotation if it fits, restarting the lock delay when allowed. */
  private tryShift(target: Piece, kick: number | null): boolean {
    if (!this.board.fits(target)) return false;
    this.landed ||= this.isGrounded();
    this.active = target;
    this.lastKick = kick;
    if (this.landed && this.lockResets < MAX_LOCK_RESETS) {
      this.lockResets++;
      this.lockTimer = 0;
    }
    this.version++;
    return true;
  }

  private detectTSpin(): TSpin {
    const { type, rotation, x, y } = this.active;
    if (type !== 'T' || this.lastKick === null) return 'none';

    const filled = T_CORNERS.map(([dx, dy]) => this.board.isBlocked(x + dx, y + dy));
    if (filled.filter(Boolean).length < 3) return 'none';

    // The two corners on the side the T points to.
    const frontFilled = filled[rotation] && filled[(rotation + 1) % 4];
    // The last kick (the long 1x2 twist) always counts as a full T-spin.
    return frontFilled || this.lastKick === 4 ? 'full' : 'mini';
  }

  private lock(): void {
    const { type, rotation, y } = this.active;
    const tSpin = this.detectTSpin();
    const lockedOut = cellsOf(type, rotation).every(([, dy]) => y + dy < HIDDEN_ROWS);

    this.board.place(this.active);
    const lines = this.board.clearLines();

    const award = scoreLock({
      lines,
      tSpin,
      level: this.level,
      perfectClear: lines > 0 && this.board.isEmpty(),
      combo: this.combo,
      backToBack: this.backToBack,
    });
    this.score += award.points;
    this.combo = award.combo;
    this.backToBack = award.backToBack;
    this.lines += lines;
    this.message = award.label;
    this.version++;

    if (lockedOut) {
      this.over = true;
    } else {
      this.spawn(this.bag.next());
    }
  }
}
