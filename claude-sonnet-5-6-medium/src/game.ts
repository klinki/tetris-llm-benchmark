/** Headless game rules: no DOM access, time only advances through update(). */

import { Board, HIDDEN_ROWS, pieceCells, type Piece } from "./board.js";
import { kicks, type PieceType, type Point, type Rotation } from "./pieces.js";
import { SevenBag, type Randomizer } from "./randomizer.js";
import { fallInterval, levelFor, Scorer, type Spin } from "./scoring.js";

export const NEXT_COUNT = 5;
export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;
const SOFT_DROP_FACTOR = 20;
const SPAWN_Y = HIDDEN_ROWS - 2;

export type Phase = "playing" | "paused" | "over";
export type Direction = -1 | 1;
export type Turn = 1 | -1;

/** Corners of the T's 3x3 box, clockwise from top-left. */
const T_CORNERS: readonly Point[] = [[0, 0], [2, 0], [2, 2], [0, 2]];

export class Game {
  board!: Board;
  piece!: Piece;
  queue!: PieceType[];
  held!: PieceType | null;
  canHold!: boolean;
  phase!: Phase;
  score!: number;
  lines!: number;
  /** Description of the latest notable clear. */
  message!: string;
  /** Bumped on every visible change, so the view knows when to redraw. */
  revision = 0;

  private randomizer!: Randomizer;
  private scorer!: Scorer;
  private softDrop = false;
  private fallTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private touchedGround = false;
  private lowestY = 0;
  /** Kick index of the last action if it was a rotation, otherwise null. */
  private lastKick: number | null = null;

  constructor(private readonly createRandomizer: () => Randomizer = () => new SevenBag()) {
    this.restart();
  }

  get level(): number {
    return levelFor(this.lines);
  }

  restart(): void {
    this.board = new Board();
    this.randomizer = this.createRandomizer();
    this.scorer = new Scorer();
    this.queue = Array.from({ length: NEXT_COUNT }, () => this.randomizer.next());
    this.held = null;
    this.canHold = true;
    this.phase = "playing";
    this.score = 0;
    this.lines = 0;
    this.message = "";
    this.softDrop = false;
    this.spawn(this.takeNext());
  }

  togglePause(): void {
    if (this.phase === "over") return;
    this.phase = this.phase === "playing" ? "paused" : "playing";
    this.revision++;
  }

  update(elapsed: number): void {
    if (this.phase !== "playing") return;

    if (!this.isGrounded()) {
      const interval = this.currentInterval();
      this.fallTimer += elapsed;
      while (this.fallTimer >= interval && this.stepDown()) {
        this.fallTimer -= interval;
        if (this.softDrop) this.score += 1;
      }
      return;
    }

    this.fallTimer = 0;
    this.touchedGround = true;
    this.lockTimer += elapsed;
    if (this.lockTimer >= LOCK_DELAY || this.lockResets >= MAX_LOCK_RESETS) this.lock();
  }

  move(direction: Direction): boolean {
    if (this.phase !== "playing") return false;
    const moved = { ...this.piece, x: this.piece.x + direction };
    if (!this.board.fits(moved)) return false;
    this.piece = moved;
    this.lastKick = null;
    this.afterShift();
    return true;
  }

  /** Turn 1 is clockwise, -1 counter-clockwise. */
  rotate(turn: Turn): boolean {
    if (this.phase !== "playing" || this.piece.type === "O") return false;
    const { type, rotation: from, x, y } = this.piece;
    const to = ((from + turn + 4) % 4) as Rotation;
    const offsets = kicks(type, from, to);
    for (let i = 0; i < offsets.length; i++) {
      const [dx, dy] = offsets[i];
      const rotated: Piece = { type, rotation: to, x: x + dx, y: y + dy };
      if (this.board.fits(rotated)) {
        this.piece = rotated;
        this.lastKick = i;
        this.afterShift();
        return true;
      }
    }
    return false;
  }

  setSoftDrop(active: boolean): void {
    if (active === this.softDrop) return;
    this.softDrop = active;
    // Pressing the key moves the piece on the very next update.
    this.fallTimer = active ? this.currentInterval() : 0;
  }

  hardDrop(): void {
    if (this.phase !== "playing") return;
    const distance = this.ghost().y - this.piece.y;
    if (distance > 0) {
      this.piece.y += distance;
      this.score += 2 * distance;
      this.lastKick = null;
    }
    this.lock();
  }

  hold(): void {
    if (this.phase !== "playing" || !this.canHold) return;
    const previous = this.held;
    this.held = this.piece.type;
    this.spawn(previous ?? this.takeNext());
    this.canHold = false;
  }

  /** Where the active piece would land. */
  ghost(): Piece {
    const ghost = { ...this.piece };
    while (this.board.fits({ ...ghost, y: ghost.y + 1 })) ghost.y++;
    return ghost;
  }

  private takeNext(): PieceType {
    this.queue.push(this.randomizer.next());
    return this.queue.shift()!;
  }

  private spawn(type: PieceType): void {
    this.piece = { type, rotation: 0, x: type === "O" ? 4 : 3, y: SPAWN_Y };
    this.fallTimer = 0;
    this.lastKick = null;
    this.lowestY = SPAWN_Y;
    this.resetLockDelay();
    this.revision++;
    if (!this.board.fits(this.piece)) {
      this.phase = "over"; // Block out.
      return;
    }
    // Guideline: drop one row right away if nothing is in the way.
    this.stepDown();
  }

  private currentInterval(): number {
    return fallInterval(this.level) / (this.softDrop ? SOFT_DROP_FACTOR : 1);
  }

  private isGrounded(): boolean {
    return !this.board.fits({ ...this.piece, y: this.piece.y + 1 });
  }

  private stepDown(): boolean {
    if (this.isGrounded()) return false;
    this.piece.y++;
    this.lastKick = null;
    this.revision++;
    this.trackLowestRow();
    return true;
  }

  /** Extended placement: moves and rotations restart the lock delay, up to a limit. */
  private afterShift(): void {
    this.revision++;
    if (this.touchedGround && this.lockResets < MAX_LOCK_RESETS) {
      this.lockResets++;
      this.lockTimer = 0;
    }
    this.trackLowestRow();
  }

  /** Reaching a new lowest row grants a fresh lock delay. */
  private trackLowestRow(): void {
    if (this.piece.y > this.lowestY) {
      this.lowestY = this.piece.y;
      this.resetLockDelay();
    }
  }

  private resetLockDelay(): void {
    this.lockTimer = 0;
    this.lockResets = 0;
    this.touchedGround = false;
  }

  /** Three-corner rule; must run before the piece is placed. */
  private detectSpin(): Spin {
    const { type, rotation, x, y } = this.piece;
    if (type !== "T" || this.lastKick === null) return "none";
    const filled = T_CORNERS.map(([dx, dy]) => this.board.isOccupied(x + dx, y + dy));
    if (filled.filter(Boolean).length < 3) return "none";
    // The two corners on the side the T points to.
    const front = filled[rotation] && filled[(rotation + 1) % 4];
    // The last kick (the "TST twist") always counts as a full spin.
    return front || this.lastKick === 4 ? "full" : "mini";
  }

  private lock(): void {
    const spin = this.detectSpin();
    const lockedOut = pieceCells(this.piece).every(([, y]) => y < HIDDEN_ROWS);
    this.board.place(this.piece);
    const cleared = this.board.clearLines();
    const perfect = cleared > 0 && this.board.isEmpty();
    const { points, label } = this.scorer.lock(cleared, spin, this.level, perfect);
    this.score += points;
    this.lines += cleared;
    if (label) this.message = label;
    this.revision++;

    if (lockedOut) {
      this.phase = "over";
      return;
    }
    this.canHold = true;
    this.spawn(this.takeNext());
  }
}
