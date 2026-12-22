// The whole game as a state machine, with no knowledge of the DOM.

import { Bag, type PieceSource } from './bag.js';
import { Board, SKYLINE } from './board.js';
import { SHAPES, kickTests, type Cell, type PieceType, type Rotation } from './pieces.js';
import {
  HARD_DROP_POINTS,
  LINES_PER_LEVEL,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEW_CHAIN,
  PREVIEW_COUNT,
  SOFT_DROP_FACTOR,
  SOFT_DROP_POINTS,
  gravityInterval,
  scoreLock,
  type Award,
  type Chain,
  type TSpin,
} from './rules.js';

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  /** Top-left corner of the piece's bounding box. */
  x: number;
  y: number;
}

export type Phase = 'playing' | 'paused' | 'over';

/** Puts the bottom of a new piece in the two rows just above the skyline. */
const SPAWN_Y = SKYLINE - 2;

/** Corners of the T's box, clockwise from top left. */
const T_CORNERS: readonly Cell[] = [[0, 0], [2, 0], [2, 2], [0, 2]];

export class Game {
  board!: Board;
  piece!: ActivePiece;
  held!: PieceType | null;
  canHold!: boolean;
  phase!: Phase;
  score!: number;
  lines!: number;
  /** The latest line clear or T-spin, for display. A new object each time. */
  lastAward!: Award | null;
  /** True while the soft drop key is held. */
  softDrop = false;

  private source!: PieceSource;
  private chain!: Chain;
  private gravityTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private hasLanded = false;
  private lowestY = 0;
  /** Index of the kick used if the last successful move was a rotation. */
  private lastKick: number | null = null;

  constructor(private readonly createSource: () => PieceSource = () => new Bag()) {
    this.reset();
  }

  get level(): number {
    return Math.floor(this.lines / LINES_PER_LEVEL) + 1;
  }

  get queue(): readonly PieceType[] {
    return this.source.peek(PREVIEW_COUNT);
  }

  reset(): void {
    this.board = new Board();
    this.source = this.createSource();
    this.held = null;
    this.canHold = true;
    this.phase = 'playing';
    this.score = 0;
    this.lines = 0;
    this.chain = { ...NEW_CHAIN };
    this.lastAward = null;
    this.spawn(this.source.next());
  }

  pause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
  }

  togglePause(): void {
    if (this.phase === 'paused') this.phase = 'playing';
    else this.pause();
  }

  /** Moves one column left (-1) or right (1). */
  shift(dx: -1 | 1): boolean {
    const { rotation, x, y } = this.piece;
    if (this.phase !== 'playing' || !this.fits(rotation, x + dx, y)) return false;
    this.piece.x += dx;
    this.lastKick = null;
    this.afterPlayerMove();
    return true;
  }

  /** Rotates clockwise (1) or anticlockwise (-1), applying SRS wall kicks. */
  rotate(direction: -1 | 1): boolean {
    if (this.phase !== 'playing') return false;
    const { type, rotation, x, y } = this.piece;
    const next = ((rotation + direction + 4) % 4) as Rotation;

    for (const [kick, [dx, dy]] of kickTests(type, rotation, next).entries()) {
      // Kick offsets point y up, the board points y down.
      if (this.fits(next, x + dx, y - dy)) {
        this.piece = { type, rotation: next, x: x + dx, y: y - dy };
        this.lastKick = kick;
        this.afterPlayerMove();
        return true;
      }
    }
    return false;
  }

  hardDrop(): void {
    if (this.phase !== 'playing') return;
    const distance = this.ghostY() - this.piece.y;
    if (distance > 0) this.lastKick = null;
    this.piece.y += distance;
    this.score += distance * HARD_DROP_POINTS;
    this.lock();
  }

  /** Swaps the falling piece with the held one, once per piece. */
  hold(): void {
    if (this.phase !== 'playing' || !this.canHold) return;
    const incoming = this.held ?? this.source.next();
    this.held = this.piece.type;
    this.canHold = false;
    this.spawn(incoming);
  }

  /** The row the falling piece would land on. */
  ghostY(): number {
    const { rotation, x } = this.piece;
    let { y } = this.piece;
    while (this.fits(rotation, x, y + 1)) y++;
    return y;
  }

  /** Advances gravity and lock delay by `dt` milliseconds. */
  update(dt: number): void {
    if (this.phase !== 'playing') return;

    const interval = gravityInterval(this.level) / (this.softDrop ? SOFT_DROP_FACTOR : 1);
    const startY = this.piece.y;
    // Clamped so that pressing soft drop cannot spend time saved up at the slower speed.
    this.gravityTimer = Math.min(this.gravityTimer, interval) + dt;
    while (this.gravityTimer >= interval && !this.isGrounded()) {
      this.gravityTimer -= interval;
      this.piece.y++;
      this.lastKick = null;
      if (this.softDrop) this.score += SOFT_DROP_POINTS;
      this.trackLowestRow();
    }

    if (!this.isGrounded()) return;
    this.gravityTimer = 0;
    this.hasLanded = true;
    // A frame spent falling does not count against the lock delay.
    if (this.piece.y === startY) this.lockTimer += dt;
    if (this.lockTimer >= LOCK_DELAY_MS || this.lockResets >= MAX_LOCK_RESETS) this.lock();
  }

  private fits(rotation: Rotation, x: number, y: number): boolean {
    return this.board.fits(SHAPES[this.piece.type][rotation], x, y);
  }

  private isGrounded(): boolean {
    const { rotation, x, y } = this.piece;
    return !this.fits(rotation, x, y + 1);
  }

  private spawn(type: PieceType): void {
    this.piece = { type, rotation: 0, x: type === 'O' ? 4 : 3, y: SPAWN_Y };
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.hasLanded = false;
    this.lastKick = null;

    if (!this.fits(0, this.piece.x, this.piece.y)) {
      this.phase = 'over'; // Block out.
      return;
    }
    if (!this.isGrounded()) this.piece.y++; // Step into view straight away.
    this.lowestY = this.piece.y;
  }

  /** "Extended placement": moving a landed piece restarts its lock delay, up to a limit. */
  private afterPlayerMove(): void {
    if (this.hasLanded && this.lockResets < MAX_LOCK_RESETS) {
      this.lockResets++;
      this.lockTimer = 0;
    }
    this.trackLowestRow();
  }

  /** Reaching a new lowest row gives the piece a fresh set of lock resets. */
  private trackLowestRow(): void {
    if (this.piece.y <= this.lowestY) return;
    this.lowestY = this.piece.y;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.hasLanded = false;
  }

  private lock(): void {
    const { type, rotation, x, y } = this.piece;
    const cells = SHAPES[type][rotation];
    const tSpin = this.detectTSpin();
    this.board.place(cells, x, y, type);
    const lockedOut = cells.every(([, dy]) => y + dy < SKYLINE);

    const lines = this.board.clearFullRows();
    const perfectClear = lines > 0 && this.board.isEmpty();
    const { award, chain } = scoreLock({ lines, tSpin, perfectClear, level: this.level }, this.chain);
    this.chain = chain;
    this.lines += lines;
    this.score += award.points;
    if (lines > 0 || tSpin !== 'none') this.lastAward = award;

    if (lockedOut) {
      this.phase = 'over';
      return;
    }
    this.canHold = true;
    this.spawn(this.source.next());
  }

  /**
   * Three-corner rule: the last move was a rotation and at least three diagonals
   * of the T's centre are solid. It is only a "mini" unless both corners on the
   * pointing side are solid, or the fifth kick was needed.
   */
  private detectTSpin(): TSpin {
    const { type, rotation, x, y } = this.piece;
    if (type !== 'T' || this.lastKick === null) return 'none';

    const corners = T_CORNERS.map(([dx, dy]) => this.board.isSolid(x + dx, y + dy));
    if (corners.filter(Boolean).length < 3) return 'none';
    const bothFront = corners[rotation] && corners[(rotation + 1) % 4];
    return bothFront || this.lastKick === 4 ? 'full' : 'mini';
  }
}
