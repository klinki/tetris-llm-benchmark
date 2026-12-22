import { Board, BUFFER_ROWS } from "./board.js";
import {
  rotationCandidates,
  SHAPES,
  type Piece,
  type PieceType,
  type Point,
  type Spin,
} from "./pieces.js";
import { PieceQueue, type Random } from "./queue.js";
import { Scoring, type ClearResult, type TSpin } from "./scoring.js";

export const PREVIEW_COUNT = 5;

const LOCK_DELAY_MS = 500;
/** Moves and rotations that may postpone locking before it is forced. */
const MAX_LOCK_RESETS = 15;
const SOFT_DROP_FACTOR = 20;
/** The Guideline speed curve is defined up to this level. */
const MAX_GRAVITY_LEVEL = 20;

/** Corners of the T's bounding box, clockwise from the top left. */
const T_CORNERS: readonly Point[] = [[0, 0], [2, 0], [2, 2], [0, 2]];
/** Using the last SRS kick always makes a T-spin a full one. */
const LAST_KICK = 4;

/** Milliseconds a piece takes to fall one row. */
export function gravityMs(level: number): number {
  const n = Math.min(level, MAX_GRAVITY_LEVEL) - 1;
  return 1000 * (0.8 - n * 0.007) ** n;
}

function spawnPiece(type: PieceType): Piece {
  return { type, rotation: 0, x: type === "O" ? 4 : 3, y: BUFFER_ROWS - 2 };
}

/** Tetris rules, independent of rendering, input and wall-clock time. */
export class Game {
  readonly board = new Board();
  readonly scoring = new Scoring();
  active!: Piece;
  held: PieceType | null = null;
  canHold = true;
  over = false;
  softDropping = false;
  /** The most recent lock that earned a named bonus. */
  lastClear: ClearResult | null = null;

  private readonly queue: PieceQueue;
  /** Fraction of a row fallen, so a speed change never causes a jump. */
  private fallProgress = 0;
  private lockTimer = 0;
  private lockResets = 0;
  /** Whether the piece has rested on something since reaching its lowest row. */
  private landed = false;
  private lowestY = 0;
  /** Index of the kick used if the last movement was a rotation, else null. */
  private lastKick: number | null = null;

  constructor(random: Random = Math.random) {
    this.queue = new PieceQueue(random, PREVIEW_COUNT);
    this.spawn(this.queue.next());
  }

  get next(): readonly PieceType[] {
    return this.queue.preview;
  }

  /** Where the active piece would land. */
  get ghost(): Piece {
    let ghost = this.active;
    for (let below = ghost; this.board.fits(below); below = { ...below, y: below.y + 1 }) {
      ghost = below;
    }
    return ghost;
  }

  /** Advances the game by the given number of milliseconds. */
  update(elapsed: number): void {
    if (this.over) return;

    if (!this.isGrounded()) {
      const gravity = gravityMs(this.scoring.level);
      const interval = this.softDropping ? gravity / SOFT_DROP_FACTOR : gravity;
      this.fallProgress += elapsed / interval;
      while (this.fallProgress >= 1 && this.fall()) {
        this.fallProgress--;
        if (this.softDropping) this.scoring.addSoftDrop(1);
      }
      return;
    }

    this.fallProgress = 0;
    this.lockTimer += elapsed;
    if (this.lockTimer >= LOCK_DELAY_MS || this.lockResets >= MAX_LOCK_RESETS) {
      this.lock();
    }
  }

  move(dx: -1 | 1): void {
    if (this.over) return;
    const moved = { ...this.active, x: this.active.x + dx };
    if (this.board.fits(moved)) this.applyMovement(moved, null);
  }

  rotate(spin: Spin): void {
    if (this.over) return;
    const candidates = rotationCandidates(this.active, spin);
    const kick = candidates.findIndex((candidate) => this.board.fits(candidate));
    if (kick !== -1) this.applyMovement(candidates[kick], kick);
  }

  hardDrop(): void {
    if (this.over) return;
    const { ghost } = this;
    const distance = ghost.y - this.active.y;
    if (distance > 0) {
      this.active = ghost;
      this.lastKick = null;
      this.scoring.addHardDrop(distance);
    }
    this.lock();
  }

  hold(): void {
    if (this.over || !this.canHold) return;
    const swapped = this.held;
    this.held = this.active.type;
    this.spawn(swapped ?? this.queue.next());
    this.canHold = false;
  }

  private spawn(type: PieceType): void {
    this.active = spawnPiece(type);
    this.canHold = true;
    this.fallProgress = 0;
    this.lastKick = null;
    this.startLockDelay();

    if (this.board.fits(this.active)) {
      this.fall(); // enter the visible field right away
    } else {
      this.over = true; // block out
    }
  }

  /** Moves the piece one row down if possible. */
  private fall(): boolean {
    const moved = { ...this.active, y: this.active.y + 1 };
    if (!this.board.fits(moved)) return false;
    this.active = moved;
    this.lastKick = null;
    this.trackLanding();
    return true;
  }

  /** Applies a player's shift or rotation, postponing the lock if allowed. */
  private applyMovement(piece: Piece, kick: number | null): void {
    this.active = piece;
    this.lastKick = kick;
    if (this.landed && this.lockResets < MAX_LOCK_RESETS) {
      this.lockResets++;
      this.lockTimer = 0;
    }
    this.trackLanding();
  }

  private trackLanding(): void {
    if (this.active.y > this.lowestY) this.startLockDelay();
    if (this.isGrounded()) this.landed = true;
  }

  private startLockDelay(): void {
    this.lowestY = this.active.y;
    this.landed = false;
    this.lockTimer = 0;
    this.lockResets = 0;
  }

  private isGrounded(): boolean {
    return !this.board.fits({ ...this.active, y: this.active.y + 1 });
  }

  private lock(): void {
    const { active, board } = this;
    const tSpin = this.detectTSpin();
    board.place(active);

    const cells = SHAPES[active.type][active.rotation];
    if (cells.every(([, y]) => active.y + y < BUFFER_ROWS)) {
      this.over = true; // lock out: entirely above the visible field
      return;
    }

    const lines = board.clearLines();
    const result = this.scoring.addLock(lines, tSpin, lines > 0 && board.isEmpty());
    if (result.label) this.lastClear = result;
    this.spawn(this.queue.next());
  }

  /** Three-corner rule; full if both corners the T points at are filled. */
  private detectTSpin(): TSpin {
    const { type, rotation, x, y } = this.active;
    if (type !== "T" || this.lastKick === null) return "none";

    const filled = T_CORNERS.map(([cx, cy]) => this.board.isFilled(x + cx, y + cy));
    if (filled.filter(Boolean).length < 3) return "none";

    const facingFilled = filled[rotation] && filled[(rotation + 1) % 4];
    return facingFilled || this.lastKick === LAST_KICK ? "full" : "mini";
  }
}
