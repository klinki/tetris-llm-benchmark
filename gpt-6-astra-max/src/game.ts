import { cellsOf, kickTests, SevenBag, type Piece, type PieceType, type Rotation } from "./pieces.js";
import { gravityInterval, scoreClear, type Spin } from "./scoring.js";

export const WIDTH = 10;
export const VISIBLE_ROWS = 20;
export const HIDDEN_ROWS = 20;
export const HEIGHT = HIDDEN_ROWS + VISIBLE_ROWS;
export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;
export const PREVIEW_COUNT = 5;

export type Cell = PieceType | null;
export type Board = Cell[][];
export type Status = "ready" | "playing" | "paused" | "over";

export interface ClearEvent {
  rows: number[];
  spin: Spin;
  points: number;
  combo: number;
  backToBack: boolean;
  perfectClear: boolean;
}

export function emptyBoard(): Board {
  return Array.from({ length: HEIGHT }, () => Array<Cell>(WIDTH).fill(null));
}

/** Pure game state: no DOM, timers, rendering, or browser dependencies. */
export class Game {
  board = emptyBoard();
  active: Piece | null = null;
  next: PieceType[] = [];
  held: PieceType | null = null;
  canHold = true;
  status: Status = "ready";
  score = 0;
  lines = 0;
  elapsed = 0;
  pieces = 0;
  combo = -1;
  backToBack = false;
  lastClear: ClearEvent | null = null;
  revision = 0;

  private bag: SevenBag;
  private fallElapsed = 0;
  private lockElapsed = 0;
  private lockResets = 0;
  private softDropping = false;
  private lastRotation: { kick: number } | null = null;

  constructor(private readonly random: () => number = Math.random) {
    this.bag = new SevenBag(random);
    this.fillQueue();
  }

  get level(): number {
    return Math.floor(this.lines / 10) + 1;
  }

  get grounded(): boolean {
    return this.active !== null && !this.fits({ ...this.active, y: this.active.y + 1 });
  }

  get lockProgress(): number {
    return this.grounded ? this.lockElapsed / LOCK_DELAY : 0;
  }

  start(): void {
    this.board = emptyBoard();
    this.bag = new SevenBag(this.random);
    this.next = [];
    this.held = null;
    this.canHold = true;
    this.score = this.lines = this.elapsed = this.pieces = 0;
    this.combo = -1;
    this.backToBack = false;
    this.lastClear = null;
    this.softDropping = false;
    this.status = "playing";
    this.fillQueue();
    this.spawn(this.takeNext());
  }

  pause(): void {
    if (this.status !== "playing") return;
    this.status = "paused";
    this.softDropping = false;
    this.revision++;
  }

  resume(): void {
    if (this.status !== "paused") return;
    this.status = "playing";
    this.revision++;
  }

  fits(piece: Piece): boolean {
    return cellsOf(piece).every(([x, y]) =>
      x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT && this.board[y]![x] === null,
    );
  }

  ghostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (this.fits({ ...this.active, y: y + 1 })) y++;
    return y;
  }

  move(direction: -1 | 1): boolean {
    if (this.status !== "playing" || !this.active) return false;
    const moved = { ...this.active, x: this.active.x + direction };
    if (!this.fits(moved)) return false;
    this.resetLockOnMove();
    this.active = moved;
    this.lastRotation = null;
    this.revision++;
    return true;
  }

  rotate(direction: -1 | 1): boolean {
    if (this.status !== "playing" || !this.active) return false;
    const rotation = ((this.active.rotation + direction + 4) % 4) as Rotation;
    const tests = kickTests(this.active.type, this.active.rotation, rotation);
    for (let kick = 0; kick < tests.length; kick++) {
      const [dx, dy] = tests[kick]!;
      const turned = { ...this.active, rotation, x: this.active.x + dx, y: this.active.y - dy };
      if (!this.fits(turned)) continue;
      this.resetLockOnMove();
      this.active = turned;
      this.lastRotation = { kick };
      this.revision++;
      return true;
    }
    return false;
  }

  softDrop(): boolean {
    if (this.status !== "playing") return false;
    this.fallElapsed = 0;
    return this.descend(true);
  }

  setSoftDrop(enabled: boolean): void {
    if (enabled === this.softDropping) return;
    this.softDropping = enabled && this.status === "playing";
    this.fallElapsed = 0;
    if (this.softDropping) this.softDrop();
  }

  hardDrop(): number {
    if (this.status !== "playing" || !this.active) return 0;
    const distance = this.ghostY() - this.active.y;
    this.active.y += distance;
    this.score += distance * 2;
    if (distance > 0) this.lastRotation = null;
    this.lock();
    return distance;
  }

  hold(): boolean {
    if (this.status !== "playing" || !this.active || !this.canHold) return false;
    const outgoing = this.active.type;
    const incoming = this.held ?? this.takeNext();
    this.held = outgoing;
    this.spawn(incoming);
    this.canHold = false;
    return true;
  }

  /** Advances chronologically so landing only uses time actually spent grounded. */
  update(milliseconds: number): void {
    if (this.status !== "playing" || !Number.isFinite(milliseconds) || milliseconds <= 0) return;
    let remaining = milliseconds;
    while (remaining > 0 && this.status === "playing" && this.active) {
      const grounded = this.grounded;
      const interval = gravityInterval(this.level) / (this.softDropping ? 20 : 1);
      const untilFall = grounded ? Infinity : Math.max(0, interval - this.fallElapsed);
      const untilLock = grounded ? Math.max(0, LOCK_DELAY - this.lockElapsed) : Infinity;
      const step = Math.min(remaining, untilFall, untilLock);
      remaining -= step;
      this.elapsed += step;
      if (grounded) {
        this.fallElapsed = 0;
        this.lockElapsed += step;
      } else {
        this.fallElapsed += step;
      }
      if (grounded && this.lockElapsed >= LOCK_DELAY) {
        this.lock();
      } else if (!grounded && this.fallElapsed >= interval) {
        this.fallElapsed = 0;
        this.descend(this.softDropping);
      }
    }
  }

  private descend(awardPoint: boolean): boolean {
    if (!this.active || this.grounded) return false;
    this.active.y++;
    if (awardPoint) this.score++;
    if (this.lockResets < MAX_LOCK_RESETS) this.lockElapsed = 0;
    this.lastRotation = null;
    this.revision++;
    return true;
  }

  private resetLockOnMove(): void {
    if (this.grounded && this.lockResets < MAX_LOCK_RESETS) {
      this.lockElapsed = 0;
      this.lockResets++;
    }
  }

  private fillQueue(): void {
    while (this.next.length < PREVIEW_COUNT) this.next.push(this.bag.next());
  }

  private takeNext(): PieceType {
    const type = this.next.shift()!;
    this.fillQueue();
    return type;
  }

  private spawn(type: PieceType): void {
    this.active = { type, rotation: 0, x: 3, y: HIDDEN_ROWS - 2 };
    this.fallElapsed = this.lockElapsed = this.lockResets = 0;
    this.lastRotation = null;
    this.revision++;
    if (!this.fits(this.active)) {
      this.finish();
      return;
    }
    // The spawn is in the buffer, followed by an immediate one-row descent.
    if (this.fits({ ...this.active, y: this.active.y + 1 })) this.active.y++;
  }

  private spinType(): Spin {
    const piece = this.active;
    if (!piece || piece.type !== "T" || !this.lastRotation) return "none";
    const occupied = (x: number, y: number): boolean =>
      x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || this.board[y]![x] !== null;
    const corners = [
      occupied(piece.x, piece.y), occupied(piece.x + 2, piece.y),
      occupied(piece.x + 2, piece.y + 2), occupied(piece.x, piece.y + 2),
    ];
    if (corners.filter(Boolean).length < 3) return "none";
    const front = corners[piece.rotation] && corners[(piece.rotation + 1) % 4];
    return front || this.lastRotation.kick === 4 ? "full" : "mini";
  }

  private lock(): void {
    if (!this.active) return;
    const spin = this.spinType();
    const lockedCells = cellsOf(this.active);
    for (const [x, y] of lockedCells) this.board[y]![x] = this.active.type;
    const rows: number[] = [];
    this.board.forEach((row, y) => {
      if (row.every((cell) => cell !== null)) rows.push(y);
    });
    if (rows.length > 0) {
      this.board = this.board.filter((_, y) => !rows.includes(y));
      while (this.board.length < HEIGHT) this.board.unshift(Array<Cell>(WIDTH).fill(null));
    }
    const perfectClear = rows.length > 0 && this.board.every((row) => row.every((cell) => cell === null));
    const result = scoreClear({
      lines: rows.length, spin, level: this.level,
      combo: this.combo, backToBack: this.backToBack, perfectClear,
    });
    this.score += result.points;
    this.combo = result.combo;
    this.backToBack = result.backToBack;
    this.lines += rows.length;
    this.pieces++;
    this.canHold = true;
    this.lastClear = {
      rows, spin, perfectClear, points: result.points,
      combo: result.combo, backToBack: result.backToBackBonus,
    };
    // Clears can rescue a piece in the buffer. Partial lock-out is allowed.
    const lockedAboveField = lockedCells.every(([, y]) =>
      rows.includes(y) || y + rows.filter((row) => row > y).length < HIDDEN_ROWS,
    );
    if (lockedAboveField && lockedCells.some(([, y]) => !rows.includes(y))) {
      this.finish();
      return;
    }
    this.spawn(this.takeNext());
  }

  private finish(): void {
    this.status = "over";
    this.active = null;
    this.softDropping = false;
    this.revision++;
  }
}
