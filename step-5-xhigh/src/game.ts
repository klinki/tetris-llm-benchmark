import {
  COLS,
  HIDDEN_ROWS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  ROWS,
  type ActivePiece,
  type Board,
  type ClearKind,
  type GameSnapshot,
  type GameStatus,
  type LineClear,
  type PieceType,
  type RandomSource,
  type Rotation,
} from "./types.js";
import { PIECES, PIECE_TYPES, SPAWN_X, SPAWN_Y, kicksFor } from "./pieces.js";

function emptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
}

type Cell = Board[number][number];

/** Fisher-Yates shuffle inside each seven-piece bag. */
class SevenBag {
  private bag: PieceType[] = [];

  constructor(private readonly random: RandomSource) {}

  next(): PieceType {
    if (this.bag.length === 0) {
      this.bag = [...PIECE_TYPES];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j]!, this.bag[i]!];
      }
    }
    return this.bag.pop()!;
  }
}

export function gravityForLevel(level: number): number {
  const seconds = Math.pow(Math.max(0.05, 0.8 - (level - 1) * 0.007), level - 1);
  return Math.max(16.67, seconds * 1000);
}

export function isDifficultClear(kind: ClearKind, lines: number): boolean {
  return lines === 4 || (kind.startsWith("tspin") && lines > 0);
}

export class TetrisGame {
  board: Board = emptyBoard();
  active: ActivePiece | null = null;
  next: PieceType[] = [];
  hold: PieceType | null = null;
  canHold = true;
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  status: GameStatus = "ready";
  lastClear: LineClear | null = null;

  private bag: SevenBag;
  private gravityElapsed = 0;
  private lockElapsed = 0;
  private lockResets = 0;
  private lastAction: "rotate" | "move" | "fall" | null = null;
  private lastKickIndex = 0;

  constructor(private readonly random: RandomSource = Math.random) {
    this.bag = new SevenBag(random);
  }

  start(): void {
    this.board = emptyBoard();
    this.bag = new SevenBag(this.random);
    this.next = [];
    this.fillQueue();
    this.hold = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.lastClear = null;
    this.status = "playing";
    this.spawn();
  }

  isOver(): boolean {
    return this.status === "over";
  }

  pause(): boolean {
    if (this.status !== "playing") return false;
    this.status = "paused";
    return true;
  }

  resume(): boolean {
    if (this.status !== "paused") return false;
    this.status = "playing";
    return true;
  }

  togglePause(): void {
    if (this.status === "paused") this.resume();
    else this.pause();
  }

  move(dx: number): boolean {
    if (!this.canPlay() || !this.active) return false;
    if (this.collides(this.active.type, this.active.rotation, this.active.x + dx, this.active.y)) {
      return false;
    }
    this.active.x += dx;
    this.lastAction = "move";
    this.lastKickIndex = 0;
    this.resetLockDelay();
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (!this.canPlay() || !this.active) return false;
    const from = this.active.rotation;
    const to = ((from + direction + 4) % 4) as Rotation;
    const kicks = kicksFor(this.active.type, from, to);
    for (let i = 0; i < kicks.length; i++) {
      const [dx, dy] = kicks[i]!;
      const x = this.active.x + dx;
      const y = this.active.y + dy;
      if (this.collides(this.active.type, to, x, y)) continue;
      this.active.rotation = to;
      this.active.x = x;
      this.active.y = y;
      this.lastAction = "rotate";
      this.lastKickIndex = i;
      this.resetLockDelay();
      return true;
    }
    return false;
  }

  softDrop(): boolean {
    if (!this.canPlay() || !this.active) return false;
    if (!this.collides(this.active.type, this.active.rotation, this.active.x, this.active.y + 1)) {
      this.active.y++;
      this.score++;
      this.lastAction = "fall";
      this.lastKickIndex = 0;
      this.resetLockDelay();
      return true;
    }
    return false;
  }

  hardDrop(): void {
    if (!this.canPlay() || !this.active) return;
    const target = this.ghostY();
    this.score += (target - this.active.y) * 2;
    this.active.y = target;
    this.lockPiece();
  }

  holdPiece(): boolean {
    if (!this.canPlay() || !this.active || !this.canHold) return false;
    const outgoing = this.active.type;
    if (this.hold === null) {
      this.hold = outgoing;
      this.spawn();
    } else {
      const incoming = this.hold;
      this.hold = outgoing;
      this.spawn(incoming);
    }
    this.canHold = false;
    return true;
  }

  ghostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (!this.collides(this.active.type, this.active.rotation, this.active.x, y + 1)) y++;
    return y;
  }

  tick(deltaMs: number): void {
    if (this.status !== "playing" || !this.active) return;
    const delta = Math.min(1000, Math.max(0, deltaMs));
    const grounded = this.collides(
      this.active.type,
      this.active.rotation,
      this.active.x,
      this.active.y + 1,
    );

    if (!grounded) {
      this.gravityElapsed += delta;
      this.lockElapsed = 0;
      const interval = gravityForLevel(this.level);
      while (this.gravityElapsed >= interval) {
        this.gravityElapsed -= interval;
        if (this.collides(this.active.type, this.active.rotation, this.active.x, this.active.y + 1)) break;
        this.active.y++;
        this.lockElapsed = 0;
      }
    } else {
      this.gravityElapsed = 0;
      this.lockElapsed += delta;
      if (this.lockElapsed >= LOCK_DELAY_MS) this.lockPiece();
    }
  }

  snapshot(): GameSnapshot {
    return {
      board: this.board.map((row) => [...row]),
      active: this.active ? { ...this.active } : null,
      next: [...this.next.slice(0, 5)],
      hold: this.hold,
      canHold: this.canHold,
      score: this.score,
      lines: this.lines,
      level: this.level,
      combo: this.combo,
      backToBack: this.backToBack,
      status: this.status,
      lastClear: this.lastClear ? { ...this.lastClear } : null,
    };
  }

  private canPlay(): this is this & { active: ActivePiece } {
    return this.status === "playing" && this.active !== null;
  }

  private fillQueue(): void {
    while (this.next.length < 5) this.next.push(this.bag.next());
  }

  private spawn(type?: PieceType): void {
    this.fillQueue();
    const pieceType = type ?? this.next.shift()!;
    this.fillQueue();
    this.active = {
      type: pieceType,
      rotation: 0,
      x: SPAWN_X(pieceType),
      y: SPAWN_Y(pieceType),
    };
    this.gravityElapsed = 0;
    this.lockElapsed = 0;
    this.lockResets = 0;
    this.lastAction = null;
    this.lastKickIndex = 0;
    if (this.collides(pieceType, 0, this.active.x, this.active.y)) {
      this.active = null;
      this.status = "over";
    }
  }

  private collides(type: PieceType, rotation: Rotation, x: number, y: number): boolean {
    const matrix = PIECES[type].rotations[rotation]!;
    for (let row = 0; row < matrix.length; row++) {
      for (let col = 0; col < matrix[row]!.length; col++) {
        if (!matrix[row]![col]) continue;
        const boardX = x + col;
        const boardY = y + row;
        if (boardX < 0 || boardX >= COLS || boardY >= ROWS || boardY < -HIDDEN_ROWS) return true;
        if (boardY >= 0 && this.board[boardY]![boardX] !== null) return true;
      }
    }
    return false;
  }

  private resetLockDelay(): void {
    if (this.lockResets < MAX_LOCK_RESETS) {
      this.lockElapsed = 0;
      this.lockResets++;
    }
  }

  private lockPiece(): void {
    if (!this.active) return;
    const { type, rotation, x, y } = this.active;
    const matrix = PIECES[type].rotations[rotation]!;
    const spin = this.detectTSpin(type, rotation, x, y);
    for (let row = 0; row < matrix.length; row++) {
      for (let col = 0; col < matrix[row]!.length; col++) {
        if (!matrix[row]![col]) continue;
        const boardY = y + row;
        if (boardY < 0) {
          this.active = null;
          this.status = "over";
          return;
        }
        this.board[boardY]![x + col] = type;
      }
    }

    this.active = null;
    this.canHold = true;
    const fullRows: number[] = [];
    for (let row = 0; row < ROWS; row++) {
      if (this.board[row]!.every((cell) => cell !== null)) fullRows.push(row);
    }
    const remainingRows = this.board.filter((_, index) => !fullRows.includes(index));
    this.board = [
      ...Array.from({ length: fullRows.length }, () => Array<Cell>(COLS).fill(null)),
      ...remainingRows,
    ];

    const count = fullRows.length;
    const perfectClear = this.board.every((row) => row.every((cell) => cell === null));
    const normalKinds: readonly ClearKind[] = ["none", "single", "double", "triple", "tetris"];
    const spinKinds: readonly ClearKind[] = ["tspin", "tspin-single", "tspin-double", "tspin-triple"];
    const kind: ClearKind = spin.kind === "tspin"
      ? spinKinds[count] ?? "tspin"
      : spin.kind === "none" && count > 0
        ? normalKinds[count] ?? "none"
        : spin.kind;
    this.lines += count;
    this.level = Math.floor(this.lines / 10) + 1;
    this.combo = count > 0 ? this.combo + 1 : -1;

    const difficult = isDifficultClear(kind, count);
    const b2bBonus = difficult && this.backToBack;
    if (count > 0) this.backToBack = difficult;

    const basePoints = this.clearPoints(kind, count);
    const clearPoints = Math.floor(basePoints * (b2bBonus ? 1.5 : 1));
    const points = (clearPoints + Math.max(0, this.combo) * 50 + (perfectClear ? this.perfectClearPoints(count) : 0)) * this.level;
    this.score += points;
    this.lastClear = {
      lines: count,
      kind,
      points,
      combo: Math.max(0, this.combo),
      backToBack: b2bBonus,
      perfectClear,
    };
    this.spawn();
  }

  private detectTSpin(type: PieceType, rotation: Rotation, x: number, y: number): { kind: ClearKind } {
    if (type !== "T" || this.lastAction !== "rotate") return { kind: "none" };
    // The T's center is at (1, 1) in its 3x3 rotation matrix.
    const cx = x + 1;
    const cy = y + 1;
    const occupied = (px: number, py: number): boolean =>
      px < 0 || px >= COLS || py >= ROWS || py < 0 || this.board[py]?.[px] != null;
    const corners = [
      occupied(cx - 1, cy - 1),
      occupied(cx + 1, cy - 1),
      occupied(cx + 1, cy + 1),
      occupied(cx - 1, cy + 1),
    ];
    // The two front corners are the diagonals beside the pointing direction.
    const front: readonly (readonly number[])[] = [[0, 1], [1, 2], [2, 3], [3, 0]];
    const frontCount = front[rotation]!.filter((index) => corners[index]).length;
    const total = corners.filter(Boolean).length;
    if (total < 3) return { kind: "none" };
    const full = frontCount === 2;
    const mini = !full && this.lastKickIndex === 4;
    return { kind: mini ? "tspin-mini" : "tspin" };
  }

  private clearPoints(kind: ClearKind, count: number): number {
    const normal = [0, 100, 300, 500, 800][count] ?? 0;
    switch (kind) {
      case "tspin-mini": return count === 0 ? 100 : count === 1 ? 200 : 400;
      case "tspin": return [400, 800, 1200, 1600][count] ?? 0;
      default: return normal;
    }
  }

  private perfectClearPoints(count: number): number {
    return count === 0 ? 0 : ([0, 800, 1200, 1800, 2000][count] ?? 0);
  }
}
