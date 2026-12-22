import { Board, VISIBLE_ROWS } from "./board.js";
import { PieceQueue } from "./pieceQueue.js";
import {
  type Piece,
  type PieceType,
  type RotationDirection,
  type Vector,
  kickTests,
  pieceCells,
  rotated,
  spawnPiece,
} from "./pieces.js";
import { Scoreboard, type TSpin } from "./scoreboard.js";

export type Phase = "playing" | "paused" | "gameOver";

const LOCK_DELAY_MS = 500;
/** Moves and rotations that may restart the lock delay before the piece must lock. */
const MAX_LOCK_RESETS = 15;
const SOFT_DROP_FACTOR = 20;
/** Gravity stops accelerating here; pieces already fall the full matrix in one frame. */
const MAX_GRAVITY_LEVEL = 20;

/** Corners of the T piece's bounding box, clockwise from the top left. */
const T_CORNERS: readonly Vector[] = [[0, 2], [2, 2], [2, 0], [0, 0]];
/** The kick that moves a T piece by 1x2 cells always makes a full T-spin. */
const FULL_T_SPIN_KICK = 4;

/** Time a piece takes to fall one row, from the Guideline speed curve. */
export function gravityMs(level: number): number {
  const step = Math.min(level, MAX_GRAVITY_LEVEL) - 1;
  return 1000 * (0.8 - step * 0.007) ** step;
}

/** Game rules without any browser dependency; advance the clock with update(). */
export class Game {
  phase!: Phase;
  board!: Board;
  scoreboard!: Scoreboard;
  queue!: PieceQueue;
  piece!: Piece;
  held!: PieceType | null;
  canHold!: boolean;

  /** Set while the player holds the soft drop key. */
  softDropping = false;
  /** Increases on every visible change, so callers can skip redundant redraws. */
  revision = 0;

  /** Fraction of a row fallen since the last step down. */
  private fallProgress = 0;
  private lockTimer = 0;
  private lockResets = 0;
  /** Whether the piece has touched the stack since reaching its lowest row. */
  private hasLanded = false;
  private lowestY = 0;
  /** Kick test used by the last rotation; null if the piece has moved since. */
  private lastKick: number | null = null;

  constructor(private readonly random: () => number = Math.random) {
    this.start();
  }

  update(elapsedMs: number): void {
    if (this.phase !== "playing") return;

    if (this.isGrounded()) {
      this.hasLanded = true;
      this.fallProgress = 0;
      this.lockTimer += elapsedMs;
      if (this.lockTimer >= LOCK_DELAY_MS || this.lockResets >= MAX_LOCK_RESETS) this.lock();
      return;
    }

    const speed = this.softDropping ? SOFT_DROP_FACTOR : 1;
    this.fallProgress += (elapsedMs * speed) / gravityMs(this.scoreboard.level);
    while (this.fallProgress >= 1 && this.fall()) {
      this.fallProgress -= 1;
      if (this.softDropping) this.scoreboard.addSoftDrop(1);
    }
  }

  move(dx: number): void {
    if (this.phase !== "playing") return;
    if (!this.tryPosition({ ...this.piece, x: this.piece.x + dx })) return;
    this.lastKick = null;
    this.resetLockDelay();
  }

  rotate(direction: RotationDirection): void {
    if (this.phase !== "playing") return;
    const { type, rotation, x, y } = this.piece;
    const target = rotated(rotation, direction);
    const kick = kickTests(type, rotation, direction).findIndex(([dx, dy]) =>
      this.tryPosition({ type, rotation: target, x: x + dx, y: y + dy }),
    );
    if (kick === -1) return;
    this.lastKick = kick;
    this.resetLockDelay();
  }

  hardDrop(): void {
    if (this.phase !== "playing") return;
    let cells = 0;
    while (this.fall()) cells++;
    this.scoreboard.addHardDrop(cells);
    this.lock();
  }

  /** Swaps the current piece with the held one; allowed once per locked piece. */
  hold(): void {
    if (this.phase !== "playing" || !this.canHold) return;
    const next = this.held ?? this.queue.next();
    this.held = this.piece.type;
    this.canHold = false;
    this.spawn(next);
  }

  pause(): void {
    if (this.phase === "playing") this.setPhase("paused");
  }

  togglePause(): void {
    if (this.phase === "paused") this.setPhase("playing");
    else this.pause();
  }

  /** Starts a new game, but only once the current one is over. */
  restart(): void {
    if (this.phase === "gameOver") this.start();
  }

  /** Where the current piece would land. */
  ghost(): Piece {
    let ghost = this.piece;
    let below = ghost;
    while (this.board.fits(below)) {
      ghost = below;
      below = { ...ghost, y: ghost.y - 1 };
    }
    return ghost;
  }

  private start(): void {
    this.board = new Board();
    this.scoreboard = new Scoreboard();
    this.queue = new PieceQueue(this.random);
    this.held = null;
    this.canHold = true;
    this.setPhase("playing");
    this.spawn(this.queue.next());
  }

  private setPhase(phase: Phase): void {
    this.phase = phase;
    this.revision++;
  }

  private spawn(type: PieceType): void {
    this.piece = spawnPiece(type);
    this.revision++;
    this.fallProgress = 0;
    this.lastKick = null;
    this.startLockDelay();

    if (!this.board.fits(this.piece)) {
      this.setPhase("gameOver"); // block out
      return;
    }
    this.fall(); // new pieces drop into view immediately
  }

  private tryPosition(piece: Piece): boolean {
    if (!this.board.fits(piece)) return false;
    this.piece = piece;
    this.revision++;
    return true;
  }

  private isGrounded(): boolean {
    return !this.board.fits({ ...this.piece, y: this.piece.y - 1 });
  }

  private fall(): boolean {
    if (!this.tryPosition({ ...this.piece, y: this.piece.y - 1 })) return false;
    this.lastKick = null;
    if (this.piece.y < this.lowestY) this.startLockDelay();
    return true;
  }

  /** Gives the piece a fresh lock delay for the row it just reached. */
  private startLockDelay(): void {
    this.lowestY = this.piece.y;
    this.hasLanded = false;
    this.lockTimer = 0;
    this.lockResets = 0;
  }

  /** Extended placement: manipulating a landed piece postpones its lock, up to a limit. */
  private resetLockDelay(): void {
    if (!this.hasLanded || this.lockResets >= MAX_LOCK_RESETS) return;
    this.lockResets++;
    this.lockTimer = 0;
  }

  private lock(): void {
    const tSpin = this.detectTSpin();
    this.board.place(this.piece);
    if (pieceCells(this.piece).every(([, y]) => y >= VISIBLE_ROWS)) {
      this.setPhase("gameOver"); // lock out
      return;
    }
    const lines = this.board.clearFullRows();
    this.scoreboard.addLock(lines, tSpin, lines > 0 && this.board.isEmpty());
    this.canHold = true;
    this.spawn(this.queue.next());
  }

  /** Three-corner rule; both corners on the pointing side make it a full T-spin. */
  private detectTSpin(): TSpin {
    const { type, rotation, x, y } = this.piece;
    if (type !== "T" || this.lastKick === null) return "none";

    const filled = T_CORNERS.map(([dx, dy]) => !this.board.isFree(x + dx, y + dy));
    if (filled.filter(Boolean).length < 3) return "none";

    const bothFront = filled[rotation] && filled[(rotation + 1) % 4];
    return bothFront || this.lastKick === FULL_T_SPIN_KICK ? "full" : "mini";
  }
}
