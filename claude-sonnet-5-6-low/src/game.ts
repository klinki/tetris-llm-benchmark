/** Game rules and state. Has no DOM dependencies; time is fed in through update(). */
import { Bag } from './bag.js';
import { Board, BUFFER_HEIGHT, type Piece } from './board.js';
import { kicks, SHAPES, type PieceType, type Rotation } from './pieces.js';
import { Scoring, type Spin } from './scoring.js';

export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;
export const PREVIEW_COUNT = 5;
const SOFT_DROP_FACTOR = 20;

export type Status = 'playing' | 'paused' | 'over';

export class Game {
  readonly board = new Board();
  readonly scoring = new Scoring();
  active!: Piece;
  held: PieceType | null = null;
  canHold = true;
  status: Status = 'playing';
  /** Description of the latest notable clear. */
  message = '';
  /** Incremented on every visible change, so the renderer can skip idle frames. */
  version = 0;

  private readonly bag: Bag;
  private softDrop = false;
  private fallTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private touchedGround = false;
  private lowestY = 0;
  /** Index of the wall kick used, if the last successful action was a rotation. */
  private lastKick: number | null = null;

  constructor(random?: () => number) {
    this.bag = new Bag(random);
    this.spawn(this.bag.next());
  }

  get next(): readonly PieceType[] {
    return this.bag.peek(PREVIEW_COUNT);
  }

  /** Where the active piece would land. */
  get ghost(): Piece {
    const ghost = { ...this.active };
    while (this.board.fits({ ...ghost, y: ghost.y + 1 })) ghost.y++;
    return ghost;
  }

  update(elapsed: number): void {
    if (this.status !== 'playing') return;

    if (!this.isGrounded()) {
      const interval = this.scoring.gravityInterval / (this.softDrop ? SOFT_DROP_FACTOR : 1);
      this.fallTimer += elapsed;
      while (this.fallTimer >= interval && !this.isGrounded()) {
        this.fallTimer -= interval;
        this.fall();
      }
      return;
    }

    this.fallTimer = 0;
    this.touchedGround = true;
    this.lockTimer += elapsed;
    if (this.lockTimer >= LOCK_DELAY || this.lockResets >= MAX_LOCK_RESETS) this.lock();
  }

  move(dx: -1 | 1): boolean {
    if (this.status !== 'playing') return false;
    const moved = { ...this.active, x: this.active.x + dx };
    if (!this.board.fits(moved)) return false;
    this.apply(moved, null);
    return true;
  }

  /** direction: 1 is clockwise, -1 anticlockwise. */
  rotate(direction: 1 | -1): boolean {
    if (this.status !== 'playing') return false;
    const { type, rotation: from, x, y } = this.active;
    const to = ((from + direction + 4) % 4) as Rotation;
    for (const [index, [dx, dy]] of kicks(type, from, to).entries()) {
      const rotated: Piece = { type, rotation: to, x: x + dx, y: y + dy };
      if (this.board.fits(rotated)) {
        this.apply(rotated, index);
        return true;
      }
    }
    return false;
  }

  setSoftDrop(on: boolean): void {
    // Make the first soft drop step happen immediately.
    if (on && !this.softDrop) this.fallTimer = this.scoring.gravityInterval / SOFT_DROP_FACTOR;
    else if (!on) this.fallTimer = 0;
    this.softDrop = on;
  }

  hardDrop(): void {
    if (this.status !== 'playing') return;
    const ghost = this.ghost;
    const distance = ghost.y - this.active.y;
    if (distance > 0) this.lastKick = null;
    this.scoring.addDrop(distance, true);
    this.active = ghost;
    this.lock();
  }

  hold(): void {
    if (this.status !== 'playing' || !this.canHold) return;
    const previous = this.held;
    this.held = this.active.type;
    this.spawn(previous ?? this.bag.next());
    this.canHold = false;
  }

  togglePause(): void {
    if (this.status === 'over') return;
    this.status = this.status === 'paused' ? 'playing' : 'paused';
    this.version++;
  }

  private spawn(type: PieceType): void {
    const piece: Piece = { type, rotation: 0, x: type === 'O' ? 4 : 3, y: BUFFER_HEIGHT - 2 };
    this.active = piece;
    this.fallTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.touchedGround = false;
    this.lastKick = null;
    this.lowestY = piece.y;
    this.version++;
    if (!this.board.fits(piece)) {
      this.status = 'over';
      return;
    }
    // Guideline: a new piece drops one row into view straight away.
    if (!this.isGrounded()) this.lowestY = ++piece.y;
  }

  private isGrounded(): boolean {
    return !this.board.fits({ ...this.active, y: this.active.y + 1 });
  }

  private fall(): void {
    this.active.y++;
    this.lastKick = null;
    if (this.softDrop) this.scoring.addDrop(1, false);
    this.trackLowest();
    this.version++;
  }

  /** Reaching a new lowest row restores the full lock delay and reset budget. */
  private trackLowest(): void {
    if (this.active.y <= this.lowestY) return;
    this.lowestY = this.active.y;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.touchedGround = false;
  }

  /** Applies a successful player move or rotation, including "move reset" lock delay. */
  private apply(piece: Piece, kick: number | null): void {
    const wasGrounded = this.isGrounded();
    this.active = piece;
    this.lastKick = kick;
    this.trackLowest();
    if ((this.touchedGround || wasGrounded) && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
    this.version++;
  }

  /** Three-corner T-Spin detection. */
  private detectSpin(): Spin {
    const { type, rotation, x, y } = this.active;
    if (type !== 'T' || this.lastKick === null) return 'none';
    // Clockwise from top left; a rotation's "front" corners are at index rotation and rotation + 1.
    const corners = [[0, 0], [2, 0], [2, 2], [0, 2]].map(([dx, dy]) => this.board.isOccupied(x + dx!, y + dy!));
    if (corners.filter(Boolean).length < 3) return 'none';
    const bothFront = corners[rotation] && corners[(rotation + 1) % 4];
    return bothFront || this.lastKick === 4 ? 'full' : 'mini';
  }

  private lock(): void {
    const spin = this.detectSpin();
    const { type, rotation, y } = this.active;
    const lockedOut = SHAPES[type][rotation]!.every(([, dy]) => y + dy < BUFFER_HEIGHT);
    this.board.place(this.active);
    const lines = this.board.clearLines();
    const label = this.scoring.addLock(lines, spin, lines > 0 && this.board.isEmpty());
    if (label) this.message = label;
    else if (lines > 0) this.message = '';
    this.version++;
    if (lockedOut) {
      this.status = 'over';
      return;
    }
    this.canHold = true;
    this.spawn(this.bag.next());
  }
}
