import { Bag } from "./bag.js";
import { Board, BUFFER_ROWS, COLUMNS } from "./board.js";
import {
  cellsOf,
  kicksFor,
  rotate,
  shapeOf,
  type Piece,
  type PieceType,
  type Point,
  type Rotation,
  type RotationDirection,
} from "./pieces.js";
import {
  gravityInterval,
  HARD_DROP_POINTS,
  isDifficultClear,
  levelFor,
  scoreLock,
  SOFT_DROP_POINTS,
  type TSpin,
} from "./scoring.js";

export const NEXT_COUNT = 5;
const SPAWN_ROW = BUFFER_ROWS - 2;
const SOFT_DROP_FACTOR = 20;
const LOCK_DELAY_MS = 500;
/** Moves and rotations that may restart the lock delay before a landed piece locks. */
const MAX_LOCK_RESETS = 15;

/** Corners of the T's bounding box, clockwise, so rotation r points at corners r and r + 1. */
const T_CORNERS: readonly Point[] = [[0, 0], [2, 0], [2, 2], [0, 2]];
/** Rotating with the last SRS kick always counts as a full T-Spin. */
const FULL_TSPIN_KICK = 4;

export type Phase = "playing" | "paused" | "over";

/** What the most recently locked piece achieved. */
export interface Clear {
  readonly rows: readonly number[];
  readonly label: string;
}

/** The complete game logic, free of any rendering, input or timing API. */
export class Game {
  readonly board = new Board();
  phase: Phase = "playing";
  score = 0;
  lines = 0;
  active!: Piece;
  held: PieceType | null = null;
  canHold = true;
  lastClear: Clear | null = null;

  private readonly bag: Bag;
  private softDropping = false;
  /** Fraction of a row the piece has fallen since its last step. */
  private fallProgress = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lowestRow = 0;
  /** Kick used by the last movement, or null if that was not a rotation. */
  private lastKick: number | null = null;
  private combo = 0;
  private backToBackReady = false;

  constructor(random?: () => number) {
    this.bag = new Bag(random);
    this.spawn(this.bag.next());
  }

  get level(): number {
    return levelFor(this.lines);
  }

  get next(): PieceType[] {
    return this.bag.peek(NEXT_COUNT);
  }

  get ghost(): Piece {
    return this.board.dropped(this.active);
  }

  /** Advances gravity and the lock delay by the elapsed milliseconds. */
  update(elapsed: number): void {
    if (this.phase !== "playing") return;

    if (this.isGrounded()) {
      this.fallProgress = 0;
      this.lockTimer += elapsed;
      if (this.lockTimer >= LOCK_DELAY_MS || this.lockResets >= MAX_LOCK_RESETS) this.lock();
      return;
    }

    const speed = this.softDropping ? SOFT_DROP_FACTOR : 1;
    this.fallProgress += (elapsed * speed) / gravityInterval(this.level);
    while (this.fallProgress >= 1 && this.fall()) {
      this.fallProgress--;
      if (this.softDropping) this.score += SOFT_DROP_POINTS;
    }
  }

  move(dx: -1 | 1): void {
    if (this.phase !== "playing") return;
    if (this.steer(dx, 0, this.active.rotation)) this.lastKick = null;
  }

  rotate(direction: RotationDirection): void {
    if (this.phase !== "playing") return;
    const { type, rotation } = this.active;
    const target = rotate(rotation, direction);
    const kick = kicksFor(type, rotation, direction).findIndex(([dx, dy]) =>
      this.steer(dx, dy, target),
    );
    if (kick !== -1) this.lastKick = kick;
  }

  setSoftDrop(enabled: boolean): void {
    // Step right away so that even the shortest tap moves the piece.
    if (enabled && !this.softDropping && this.phase === "playing" && this.fall()) {
      this.fallProgress = 0;
      this.score += SOFT_DROP_POINTS;
    }
    this.softDropping = enabled;
  }

  hardDrop(): void {
    if (this.phase !== "playing") return;
    while (this.fall()) this.score += HARD_DROP_POINTS;
    this.lock();
  }

  /** Swaps the active piece with the held one, once per piece. */
  hold(): void {
    if (this.phase !== "playing" || !this.canHold) return;
    const swapped = this.held ?? this.bag.next();
    this.held = this.active.type;
    this.spawn(swapped);
    this.canHold = false;
  }

  togglePause(): void {
    if (this.phase === "playing") this.phase = "paused";
    else if (this.phase === "paused") this.phase = "playing";
  }

  private spawn(type: PieceType): void {
    const width = Math.max(...shapeOf(type).map(([x]) => x)) + 1;
    this.active = { type, rotation: 0, x: Math.floor((COLUMNS - width) / 2), y: SPAWN_ROW };
    this.canHold = true;
    this.fallProgress = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lowestRow = SPAWN_ROW;
    this.lastKick = null;

    if (!this.board.fits(this.active)) this.phase = "over"; // Block out
    else this.fall(); // Pieces enter the visible field immediately.
  }

  private isGrounded(): boolean {
    return !this.board.fits({ ...this.active, y: this.active.y + 1 });
  }

  private fall(): boolean {
    if (!this.tryPlace(0, 1, this.active.rotation)) return false;
    this.lastKick = null;
    return true;
  }

  /** A player movement: restarts the lock delay if the piece touches the ground. */
  private steer(dx: number, dy: number, rotation: Rotation): boolean {
    const wasGrounded = this.isGrounded();
    if (!this.tryPlace(dx, dy, rotation)) return false;
    if (wasGrounded || this.isGrounded()) {
      this.lockTimer = 0;
      this.lockResets++;
    }
    return true;
  }

  private tryPlace(dx: number, dy: number, rotation: Rotation): boolean {
    const { type, x, y } = this.active;
    const moved: Piece = { type, rotation, x: x + dx, y: y + dy };
    if (!this.board.fits(moved)) return false;
    this.active = moved;
    if (moved.y > this.lowestRow) {
      this.lowestRow = moved.y;
      this.lockTimer = 0;
      this.lockResets = 0;
    }
    return true;
  }

  private lock(): void {
    const tSpin = this.detectTSpin();
    this.board.place(this.active);

    if (cellsOf(this.active).every(([, y]) => y < BUFFER_ROWS)) {
      this.phase = "over"; // Lock out: the piece rests entirely above the visible field.
      return;
    }

    const rows = this.board.clearFullRows();
    this.award(rows, tSpin);
    this.spawn(this.bag.next());
  }

  private award(rows: number[], tSpin: TSpin): void {
    const lines = rows.length;
    const { points, label } = scoreLock({
      lines,
      tSpin,
      level: this.level,
      combo: this.combo,
      backToBackReady: this.backToBackReady,
      perfectClear: lines > 0 && this.board.isEmpty(),
    });
    this.score += points;
    this.lines += lines;
    if (lines > 0) {
      this.combo++;
      this.backToBackReady = isDifficultClear(lines, tSpin);
    } else {
      this.combo = 0;
    }
    if (label) this.lastClear = { rows, label };
  }

  /** The 3-corner rule: a T whose last movement was a rotation into a tight spot. */
  private detectTSpin(): TSpin {
    const { type, rotation, x, y } = this.active;
    if (type !== "T" || this.lastKick === null) return "none";

    const corners = T_CORNERS.map(([dx, dy]) => this.board.isOccupied(x + dx, y + dy));
    if (corners.filter(Boolean).length < 3) return "none";

    const facesTwoCorners = corners[rotation] && corners[(rotation + 1) % 4];
    return facesTwoCorners || this.lastKick === FULL_TSPIN_KICK ? "full" : "mini";
  }
}
