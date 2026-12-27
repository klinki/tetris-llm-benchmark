import { Board, HIDDEN, WIDTH } from "./board.js";
import { boxSize, createPiece, pieceCells, wallKicks, type Cell, type Piece, type PieceType } from "./pieces.js";
import { SevenBag, type PieceSource } from "./randomizer.js";
import {
  CLEAR_DELAY,
  COUNTDOWN,
  LOCK_DELAY,
  MAX_LOCK_RESETS,
  SOFT_DROP_FACTOR,
  gravityInterval,
  isDifficult,
  levelFor,
  scoreLock,
  type Spin,
} from "./rules.js";

/** Pieces shown in the next queue (the Guideline recommends six). */
export const NEXT_COUNT = 6;

/** Row where a new piece's bounding box starts: just above the visible playfield. */
const SPAWN_ROW = HIDDEN - 2;

/** What happened when a piece locked. */
export interface LockResult {
  lines: number;
  spin: Spin;
  backToBack: boolean;
}

/** Corners on the side a T points to, per rotation state, as offsets from the T's centre. */
const FRONT_CORNERS: ReadonlyArray<readonly Cell[]> = [
  [[-1, -1], [1, -1]], // pointing up
  [[1, -1], [1, 1]], // pointing right
  [[-1, 1], [1, 1]], // pointing down
  [[-1, -1], [-1, 1]], // pointing left
];

/** The two corners behind a T's pointing side. */
const BACK_CORNERS: ReadonlyArray<readonly Cell[]> = [
  [[-1, 1], [1, 1]],
  [[-1, -1], [-1, 1]],
  [[-1, -1], [1, -1]],
  [[1, -1], [1, 1]],
];

/**
 * A game of Tetris following the Tetris Guideline. The game has no knowledge
 * of the browser: the UI feeds it player actions and time steps, and reads
 * its public fields to draw the current state.
 */
export class Game {
  readonly board = new Board();
  /** Upcoming pieces; queue[0] spawns next. */
  readonly queue: PieceType[] = [];
  /** The piece waiting in the hold box, if any. */
  hold: PieceType | null = null;
  /** Whether the current piece may be swapped into the hold box. */
  canHold = true;
  /** The falling piece, or null while lines are clearing or after a top out. */
  piece: Piece | null = null;
  score = 0;
  lines = 0;
  /** Consecutive line clears so far, minus one. -1 when no combo is running. */
  combo = -1;
  gameOver = false;
  /** Seconds left in the countdown before play starts. */
  countdown = COUNTDOWN;
  /** Full rows that have been cleared and are about to disappear. */
  clearingRows: readonly number[] = [];
  /** Seconds left before the clearing rows disappear. */
  clearTimer = 0;
  /** The most recent line clear or T-spin, or null if the last lock scored neither. */
  lastClear: LockResult | null = null;

  private backToBack = false;
  private softDropping = false;
  /** Seconds accumulated towards the next gravity step. */
  private dropTimer = 0;
  /** Seconds the current piece has rested on the stack. */
  private lockTimer = 0;
  private lockResets = 0;
  /** Lowest row reached by the current piece; reaching a lower one restores the lock resets. */
  private lowestRow = 0;
  /** Whether the last successful action was a rotation, which T-spin detection depends on. */
  private rotatedLast = false;
  /** Index of the wall kick test used by the last rotation. */
  private lastKick = 0;

  constructor(private readonly source: PieceSource = new SevenBag()) {
    this.reset();
  }

  /** The current level, which drives gravity and the score multiplier. */
  get level(): number {
    return levelFor(this.lines);
  }

  /** Starts a new game. */
  reset(): void {
    this.board.clear();
    this.score = 0;
    this.lines = 0;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.hold = null;
    this.lastClear = null;
    this.clearingRows = [];
    this.clearTimer = 0;
    this.countdown = COUNTDOWN;
    this.softDropping = false;
    this.queue.length = 0;
    this.spawnNext();
  }

  /** Advances the game by `dt` seconds. */
  update(dt: number): void {
    if (this.gameOver) return;

    if (this.clearTimer > 0) {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) this.finishClear();
      return;
    }
    if (this.countdown > 0) {
      this.countdown -= dt;
      return;
    }
    const piece = this.piece;
    if (!piece) return;

    this.applyGravity(piece, dt);

    // A piece resting on the stack locks after a delay; falling freely cancels the delay.
    if (this.isGrounded()) {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY) this.lockPiece(piece);
    } else {
      this.lockTimer = 0;
    }
  }

  /** Whether the piece is resting on the stack or the floor and cannot fall further. */
  isGrounded(): boolean {
    const piece = this.piece;
    return piece !== null && !this.board.fits(piece, 0, 1);
  }

  /** The row the piece's bounding box would end up in if it fell straight down. */
  ghostY(): number {
    const piece = this.piece;
    if (!piece) return 0;
    let y = piece.y;
    while (this.board.fits(piece, 0, y + 1 - piece.y)) y++;
    return y;
  }

  moveLeft(): boolean {
    return this.shift(-1);
  }

  moveRight(): boolean {
    return this.shift(1);
  }

  /** Rotates the piece a quarter turn; returns false when no rotation or wall kick fits. */
  rotate(clockwise: boolean): boolean {
    const piece = this.active;
    if (!piece) return false;

    const rotation = (piece.rotation + (clockwise ? 1 : 3)) % 4;
    const kicks = wallKicks(piece.type, clockwise, piece.rotation);
    for (let i = 0; i < kicks.length; i++) {
      const [dx, dy] = kicks[i];
      if (!this.board.fits({ ...piece, rotation }, dx, dy)) continue;
      piece.rotation = rotation;
      piece.x += dx;
      piece.y += dy;
      this.rotatedLast = true;
      this.lastKick = i;
      this.afterMove(piece);
      return true;
    }
    return false;
  }

  /** Holds the current piece, swapping it with the held piece if there is one. */
  holdPiece(): void {
    const piece = this.active;
    if (!piece || !this.canHold) return;

    const held = this.hold;
    this.hold = piece.type;
    if (held) {
      this.spawn(held);
    } else {
      this.spawnNext();
    }
    // Hold may not be used again until the next piece locks.
    this.canHold = false;
  }

  /** Drops the piece straight to its landing spot and locks it. */
  hardDrop(): void {
    const piece = this.active;
    if (!piece) return;
    while (this.board.fits(piece, 0, 1)) {
      piece.y++;
      this.score += 2;
      this.rotatedLast = false;
    }
    this.lockPiece(piece);
  }

  /** Soft drop makes the piece fall faster while held down, scoring one point per row. */
  setSoftDropping(dropping: boolean): void {
    this.softDropping = dropping;
  }

  /** The piece that accepts input, or null while the game is over, counting down or clearing lines. */
  private get active(): Piece | null {
    return this.gameOver || this.countdown > 0 || this.clearTimer > 0 ? null : this.piece;
  }

  private shift(dx: number): boolean {
    const piece = this.active;
    if (!piece || !this.board.fits(piece, dx)) return false;
    piece.x += dx;
    this.rotatedLast = false;
    this.afterMove(piece);
    return true;
  }

  private applyGravity(piece: Piece, dt: number): void {
    const gravity = gravityInterval(this.level);
    const interval = this.softDropping ? gravity / SOFT_DROP_FACTOR : gravity;

    // Several rows can pass in one step at high speeds, but the loop stops as soon as the piece lands.
    this.dropTimer += dt;
    while (this.dropTimer >= interval) {
      this.dropTimer -= interval;
      if (!this.board.fits(piece, 0, 1)) {
        this.dropTimer = 0;
        break;
      }
      piece.y++;
      if (this.softDropping) this.score++;
      this.rotatedLast = false;
      this.reachLower(piece);
    }
  }

  /** Bookkeeping after a move or rotation: track progress downwards and restart the lock delay when resting on the stack. */
  private afterMove(piece: Piece): void {
    this.reachLower(piece);
    if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockResets++;
      this.lockTimer = 0;
    }
  }

  /** A piece that reaches a row lower than it ever had gets a fresh set of lock delay restarts. */
  private reachLower(piece: Piece): void {
    if (piece.y > this.lowestRow) {
      this.lowestRow = piece.y;
      this.lockResets = 0;
    }
  }

  private spawn(type: PieceType): void {
    const piece = createPiece(type, Math.floor((WIDTH - boxSize(type)) / 2), SPAWN_ROW);

    // Block out: the game ends when a piece spawns overlapping settled blocks.
    if (!this.board.fits(piece)) {
      this.gameOver = true;
      this.piece = null;
      return;
    }

    this.piece = piece;
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.rotatedLast = false;

    // The Guideline spawns pieces above the playfield and drops them one row when it is free.
    if (this.board.fits(piece, 0, 1)) piece.y++;
    this.lowestRow = piece.y;
    this.lockResets = 0;
  }

  private spawnNext(): void {
    this.spawn(this.queue.shift() ?? this.source.next());
    while (this.queue.length < NEXT_COUNT) this.queue.push(this.source.next());
    this.canHold = true;
  }

  private lockPiece(piece: Piece): void {
    const spin = this.spinOf(piece);
    this.board.lock(piece);

    // Lock out: a piece that locks entirely above the visible playfield ends the game.
    if (pieceCells(piece).every(([, y]) => y < HIDDEN)) {
      this.gameOver = true;
      this.piece = null;
      return;
    }

    const rows = this.board.fullRows();
    const lines = rows.length;
    const difficult = isDifficult(lines, spin);
    const chained = difficult && this.backToBack;
    const level = this.level;

    if (lines > 0) {
      this.combo++;
      this.lines += lines;
    } else {
      this.combo = -1;
    }
    this.score += scoreLock(lines, spin, this.combo, chained, level);
    // Only line clears affect the back-to-back chain: difficult ones extend it, easy ones break it.
    if (lines > 0) this.backToBack = difficult;
    this.lastClear = lines > 0 || spin !== "none" ? { lines, spin, backToBack: chained } : null;

    this.piece = null;
    if (lines > 0) {
      // Leave the full rows in place briefly so the clear can be shown.
      this.clearingRows = rows;
      this.clearTimer = CLEAR_DELAY;
    } else {
      this.spawnNext();
    }
  }

  private finishClear(): void {
    const rows = this.clearingRows;
    this.clearingRows = [];
    this.clearTimer = 0;
    this.board.removeRows(rows);
    this.spawnNext();
  }

  /** Classifies a lock by the Guideline 3-corner rule: the T's last move was a rotation and at least three of the cells around its centre are filled. */
  private spinOf(piece: Piece): Spin {
    if (piece.type !== "T" || !this.rotatedLast) return "none";

    const cx = piece.x + 1;
    const cy = piece.y + 1;
    const filled = ([dx, dy]: Cell): boolean => !this.board.isFree(cx + dx, cy + dy);
    const front = FRONT_CORNERS[piece.rotation].filter(filled).length;
    const back = BACK_CORNERS[piece.rotation].filter(filled).length;
    if (front + back < 3) return "none";

    // It is a full T-spin when both corners on the pointing side are filled or the
    // piece was kicked by the fifth ("triple") test; otherwise it is a mini T-spin.
    return front === 2 || this.lastKick === 4 ? "full" : "mini";
  }
}
