import { Bag } from "./bag.js";
import { Board } from "./board.js";
import {
  HARD_DROP_POINTS,
  HIDDEN_ROWS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  MIN_SOFT_DROP_MS,
  SOFT_DROP_FACTOR,
  SOFT_DROP_POINTS,
} from "./constants.js";
import { PIECES, PIECE_TYPES, type PieceType, type Rotation } from "./pieces.js";
import { gravityIntervalMs, levelForLines, scoreClear } from "./scoring.js";
import { getKicks } from "./srs.js";

/** The falling piece; row and col are the top-left corner of its bounding box. */
export interface ActivePiece {
  readonly type: PieceType;
  rotation: Rotation;
  row: number;
  col: number;
}

export interface ClearReport {
  readonly label: string;
  readonly points: number;
  /** Consecutive line clears including this one; 0 when there is no chain. */
  readonly combo: number;
}

type TSpin = "none" | "mini" | "full";

/** The kick test that makes any T-spin a full one, even without both front corners. */
const LAST_KICK_TEST = 4;

/**
 * The whole game, with no dependency on the browser: the page feeds it time and
 * key presses, then draws its state. Every rule lives here so it can be tested headless.
 */
export class Game {
  readonly board = new Board();

  /** The falling piece. */
  active!: ActivePiece;

  /** The piece stored by the hold key, or null while nothing is held. */
  heldPiece: PieceType | null = null;

  score = 0;
  lines = 0;
  level = 1;

  /** True once the player has topped out; only a restart leaves this state. */
  over = false;

  paused = false;

  /** True while the down key is held. */
  softDropping = false;

  /** Called after every piece that scores, so the page can announce it. */
  onClear: ((report: ClearReport) => void) | null = null;

  private readonly bag: Bag;
  private canHold = true;
  /** Consecutive line clears before the current piece; 0 when there is no chain. */
  private combo = 0;
  private backToBack = false;
  private dropTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  /** Lowest row the piece has reached, which decides when the lock delay allowance renews. */
  private lowestRow = 0;
  private lastMoveWasRotation = false;
  private lastKickIndex = 0;

  constructor(random: () => number = Math.random) {
    this.bag = new Bag(random);
    this.spawn(this.bag.next());
  }

  /** Advances gravity and the lock delay by `elapsedMs`. */
  update(elapsedMs: number): void {
    if (this.over || this.paused) return;

    const interval = this.dropInterval();
    this.dropTimer += elapsedMs;
    while (this.dropTimer >= interval) {
      if (!this.slide(0, 1)) {
        this.dropTimer = 0;
        break;
      }
      this.dropTimer -= interval;
      if (this.softDropping) this.score += SOFT_DROP_POINTS;
    }

    if (this.isGrounded()) {
      this.lockTimer += elapsedMs;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lock();
    } else if (this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
    }
  }

  /** Slides the piece one column left (-1) or right (1); false if something is in the way. */
  move(direction: -1 | 1): boolean {
    if (this.over || this.paused) return false;
    return this.slide(direction, 0);
  }

  /** Rotates the piece with Super Rotation System wall kicks; false if no kick fits. */
  rotate(clockwise: boolean): boolean {
    if (this.over || this.paused) return false;

    const { type, rotation, row, col } = this.active;
    const target = ((rotation + (clockwise ? 1 : 3)) % 4) as Rotation;
    const cells = PIECES[type].rotations[target];
    const kicks = getKicks(type, rotation, target);
    const wasGrounded = this.isGrounded();

    for (let i = 0; i < kicks.length; i++) {
      const [dx, dy] = kicks[i];
      const kickRow = row - dy; // the kick tables count upwards
      const kickCol = col + dx;
      if (this.board.collides(cells, kickRow, kickCol)) continue;

      this.active.rotation = target;
      this.active.row = kickRow;
      this.active.col = kickCol;
      this.lastMoveWasRotation = true;
      this.lastKickIndex = i;
      if (kickRow > this.lowestRow) {
        this.lowestRow = kickRow;
        this.lockResets = 0;
      }
      if (wasGrounded || this.isGrounded()) this.refreshLockDelay();
      return true;
    }
    return false;
  }

  setSoftDrop(active: boolean): void {
    this.softDropping = active;
  }

  /** Drops the piece straight to the ghost position and locks it. */
  hardDrop(): void {
    if (this.over || this.paused) return;

    const distance = this.ghostRow() - this.active.row;
    this.score += distance * HARD_DROP_POINTS;
    if (distance > 0) {
      this.active.row += distance;
      this.lastMoveWasRotation = false;
    }
    this.lock();
  }

  /** Swaps the falling piece with the held one; allowed once per piece. */
  hold(): boolean {
    if (this.over || this.paused || !this.canHold) return false;

    const current = this.active.type;
    const swapped = this.heldPiece;
    this.heldPiece = current;
    this.canHold = false;
    this.spawn(swapped ?? this.bag.next());
    return true;
  }

  restart(): void {
    this.board.clear();
    this.heldPiece = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = 0;
    this.backToBack = false;
    this.over = false;
    this.paused = false;
    this.softDropping = false;
    this.spawn(this.bag.next());
  }

  togglePause(): void {
    if (!this.over) this.paused = !this.paused;
  }

  /** Row the falling piece would land on if dropped now. */
  ghostRow(): number {
    const { type, rotation, row, col } = this.active;
    const cells = PIECES[type].rotations[rotation];
    let landing = row;
    while (!this.board.collides(cells, landing + 1, col)) landing++;
    return landing;
  }

  /** The upcoming pieces in the order they will be dealt. */
  nextPieces(count = 5): PieceType[] {
    return this.bag.peek(count);
  }

  private dropInterval(): number {
    const gravity = gravityIntervalMs(this.level);
    if (!this.softDropping) return gravity;
    return Math.min(gravity, Math.max(gravity / SOFT_DROP_FACTOR, MIN_SOFT_DROP_MS));
  }

  private isGrounded(): boolean {
    const { type, rotation, row, col } = this.active;
    return this.board.collides(PIECES[type].rotations[rotation], row + 1, col);
  }

  /** Slides the piece if the cells are free; a side step while resting refreshes the lock delay. */
  private slide(dCol: number, dRow: number): boolean {
    const { type, rotation, row, col } = this.active;
    if (this.board.collides(PIECES[type].rotations[rotation], row + dRow, col + dCol)) return false;

    const wasGrounded = this.isGrounded();
    this.active.col += dCol;
    this.active.row += dRow;
    this.lastMoveWasRotation = false;
    if (this.active.row > this.lowestRow) {
      this.lowestRow = this.active.row;
      this.lockResets = 0;
    }
    if (dRow === 0 && (wasGrounded || this.isGrounded())) this.refreshLockDelay();
    return true;
  }

  /** Gives the piece another full lock delay, until it has used up its allowance. */
  private refreshLockDelay(): void {
    if (this.lockResets >= MAX_LOCK_RESETS) return;
    this.lockResets++;
    this.lockTimer = 0;
  }

  private spawn(type: PieceType): void {
    const piece = PIECES[type];
    this.active = { type, rotation: 0, row: HIDDEN_ROWS - 2, col: piece.spawnCol };
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lowestRow = this.active.row;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;

    // Block out: the spawn rows are already occupied.
    if (this.board.collides(piece.rotations[0], this.active.row, this.active.col)) {
      this.over = true;
      return;
    }
    this.slide(0, 1); // a fresh piece drops one row when nothing is in its way
  }

  private lock(): void {
    const { type, rotation, row, col } = this.active;
    const cells = PIECES[type].rotations[rotation];
    this.board.place(cells, row, col, PIECE_TYPES.indexOf(type) + 1);

    // Lock out: no part of the piece reached the visible field.
    if (cells.every(([cellRow]) => row + cellRow < HIDDEN_ROWS)) {
      this.over = true;
      return;
    }

    const tSpin = type === "T" && this.lastMoveWasRotation ? this.tSpinKind(rotation, row, col) : "none";
    const cleared = this.board.clearLines();
    this.scoreLock(cleared, tSpin, cleared > 0 && this.board.isEmpty());

    this.canHold = true;
    this.spawn(this.bag.next());
  }

  private scoreLock(cleared: number, tSpin: TSpin, perfectClear: boolean): void {
    const { points, label, difficult } = scoreClear({
      lines: cleared,
      tSpin: tSpin !== "none",
      mini: tSpin === "mini",
      level: this.level,
      backToBack: this.backToBack,
      combo: this.combo + 1,
      perfectClear,
    });
    this.score += points;

    if (cleared > 0) {
      this.combo++;
      this.lines += cleared;
      this.level = levelForLines(this.lines);
      this.backToBack = difficult; // a plain clear breaks the chain
    } else {
      this.combo = 0;
    }
    if (label) this.onClear?.({ label, points, combo: this.combo });
  }

  /**
   * A T-spin needs at least three of the four corners of the T's box to be filled.
   * It is only a mini when both corners the T points at are free and the piece
   * did not arrive through the last kick test.
   */
  private tSpinKind(rotation: Rotation, row: number, col: number): TSpin {
    const corner = (cellRow: number, cellCol: number) => this.board.isBlocked(row + cellRow, col + cellCol);
    const topLeft = corner(0, 0);
    const topRight = corner(0, 2);
    const bottomLeft = corner(2, 0);
    const bottomRight = corner(2, 2);
    const filled = [topLeft, topRight, bottomLeft, bottomRight].filter(Boolean).length;
    if (filled < 3) return "none";

    const frontCorners: readonly boolean[] = [
      [topLeft, topRight], // pointing up
      [topRight, bottomRight], // pointing right
      [bottomLeft, bottomRight], // pointing down
      [topLeft, bottomLeft], // pointing left
    ][rotation];
    const bothFrontCorners = frontCorners[0] && frontCorners[1];
    return bothFrontCorners || this.lastKickIndex === LAST_KICK_TEST ? "full" : "mini";
  }
}
