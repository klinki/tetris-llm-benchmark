import { SevenBagRandomizer, type RandomFn } from "./bag.js";
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BUFFER_HEIGHT,
  LINES_PER_LEVEL,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_QUEUE_SIZE,
  PIECE_SHAPES,
  SOFT_DROP_INTERVAL_MS,
  getGravityIntervalMs,
  getWallKicks,
} from "./constants.js";
import type {
  ActivePiece,
  Cell,
  ClearEvent,
  GameSnapshot,
  PieceType,
  Point,
  Rotation,
  RotationDirection,
  TSpinKind,
} from "./types.js";

export interface TetrisGameOptions {
  rng?: RandomFn;
  startLevel?: number;
}

export class TetrisGame {
  private board: Cell[][] = [];
  private readonly bag: SevenBagRandomizer;
  private readonly startLevel: number;

  private active: ActivePiece | null = null;
  private holdPiece: PieceType | null = null;
  private holdLocked = false;

  private score = 0;
  private lines = 0;
  private level = 1;
  private combo = -1;
  private backToBack = false;
  private gameOver = false;
  private paused = false;
  private lastClear: ClearEvent | null = null;
  private clearSeq = 0;

  private gravityTimerMs = 0;
  private lockTimerMs = 0;
  private lockResets = 0;
  private lowestY = 0;
  private lastActionWasRotation = false;
  private lastKickIndex = 0;

  constructor(options: TetrisGameOptions = {}) {
    this.bag = new SevenBagRandomizer(options.rng);
    this.startLevel = Math.max(1, Math.floor(options.startLevel ?? 1));
    this.reset();
  }

  public reset(): void {
    this.board = Array.from({ length: BOARD_HEIGHT }, () =>
      Array<Cell>(BOARD_WIDTH).fill(null),
    );
    this.bag.reset();
    this.active = null;
    this.holdPiece = null;
    this.holdLocked = false;
    this.score = 0;
    this.lines = 0;
    this.level = this.startLevel;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.paused = false;
    this.lastClear = null;
    this.clearSeq = 0;
    this.gravityTimerMs = 0;
    this.lockTimerMs = 0;
    this.lockResets = 0;
    this.lowestY = 0;
    this.lastActionWasRotation = false;
    this.lastKickIndex = 0;
    this.spawnNext();
  }

  public togglePause(): boolean {
    if (this.gameOver) {
      return false;
    }
    this.paused = !this.paused;
    return this.paused;
  }

  public isGameOver(): boolean {
    return this.gameOver;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public moveHorizontal(dx: -1 | 1): boolean {
    if (!this.canAct() || !this.active) {
      return false;
    }
    const nextX = this.active.x + dx;
    if (!this.canPlace(this.active.type, this.active.rotation, nextX, this.active.y)) {
      return false;
    }
    this.active.x = nextX;
    this.lastActionWasRotation = false;
    this.onGroundedAdjustment();
    return true;
  }

  public rotate(direction: RotationDirection): boolean {
    if (!this.canAct() || !this.active) {
      return false;
    }
    const from = this.active.rotation;
    const to = (((from + direction) % 4 + 4) % 4) as Rotation;
    const kicks = getWallKicks(this.active.type, from, to);

    for (let i = 0; i < kicks.length; i++) {
      const kick = kicks[i]!;
      const nextX = this.active.x + kick.x;
      const nextY = this.active.y + kick.y;
      if (this.canPlace(this.active.type, to, nextX, nextY)) {
        this.active.x = nextX;
        this.active.y = nextY;
        this.active.rotation = to;
        this.lastActionWasRotation = true;
        this.lastKickIndex = i;
        if (nextY > this.lowestY) {
          this.lowestY = nextY;
          this.lockResets = 0;
        }
        this.onGroundedAdjustment();
        return true;
      }
    }
    return false;
  }

  public softDropStep(): boolean {
    if (!this.canAct() || !this.active) {
      return false;
    }
    const nextY = this.active.y + 1;
    if (!this.canPlace(this.active.type, this.active.rotation, this.active.x, nextY)) {
      return false;
    }
    this.active.y = nextY;
    this.score += 1;
    this.gravityTimerMs = 0;
    this.lockTimerMs = 0;
    this.lastActionWasRotation = false;
    if (nextY > this.lowestY) {
      this.lowestY = nextY;
      this.lockResets = 0;
    }
    return true;
  }

  public hardDrop(): number {
    if (!this.canAct() || !this.active) {
      return 0;
    }
    const ghostY = this.computeGhostY(this.active);
    const distance = ghostY - this.active.y;
    if (distance > 0) {
      this.active.y = ghostY;
      this.score += distance * 2;
      this.lastActionWasRotation = false;
    }
    this.lockActivePiece();
    return distance;
  }

  public hold(): boolean {
    if (!this.canAct() || !this.active || this.holdLocked) {
      return false;
    }
    const currentType = this.active.type;
    this.holdLocked = true;
    if (this.holdPiece === null) {
      this.holdPiece = currentType;
      this.spawnNext();
    } else {
      const swapped = this.holdPiece;
      this.holdPiece = currentType;
      this.spawnPiece(swapped);
    }
    return true;
  }

  public tick(dtMs: number, softDropping = false): void {
    if (!this.canAct() || !this.active || dtMs <= 0) {
      return;
    }

    const gravityInterval = getGravityIntervalMs(this.level);
    const dropInterval = softDropping
      ? Math.min(gravityInterval, SOFT_DROP_INTERVAL_MS)
      : gravityInterval;

    if (!this.isGrounded()) {
      this.gravityTimerMs += dtMs;
      while (this.gravityTimerMs >= dropInterval) {
        this.gravityTimerMs -= dropInterval;
        const nextY = this.active.y + 1;
        if (this.canPlace(this.active.type, this.active.rotation, this.active.x, nextY)) {
          this.active.y = nextY;
          this.lastActionWasRotation = false;
          this.lockTimerMs = 0;
          if (softDropping) {
            this.score += 1;
          }
          if (nextY > this.lowestY) {
            this.lowestY = nextY;
            this.lockResets = 0;
          }
        } else {
          this.gravityTimerMs = 0;
          break;
        }
      }
      return;
    }

    this.gravityTimerMs = 0;
    this.lockTimerMs += dtMs;
    if (this.lockTimerMs >= LOCK_DELAY_MS) {
      this.lockActivePiece();
    }
  }

  public getGhostY(): number | null {
    if (!this.active) {
      return null;
    }
    return this.computeGhostY(this.active);
  }

  public getActiveCells(): Point[] {
    if (!this.active) {
      return [];
    }
    return this.getPieceCells(
      this.active.type,
      this.active.rotation,
      this.active.x,
      this.active.y,
    );
  }

  public getSnapshot(): GameSnapshot {
    return {
      board: this.board,
      active: this.active ? { ...this.active } : null,
      ghostY: this.getGhostY(),
      hold: this.holdPiece,
      holdLocked: this.holdLocked,
      next: this.bag.peek(NEXT_QUEUE_SIZE),
      score: this.score,
      lines: this.lines,
      level: this.level,
      combo: this.combo,
      backToBack: this.backToBack,
      gameOver: this.gameOver,
      paused: this.paused,
      lastClear: this.lastClear ? { ...this.lastClear } : null,
    };
  }

  // Test/debug helper to set a board cell directly
  public setCell(x: number, y: number, value: Cell): void {
    if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
      this.board[y]![x] = value;
    }
  }

  private canAct(): boolean {
    return !this.gameOver && !this.paused;
  }

  private isGrounded(): boolean {
    if (!this.active) {
      return false;
    }
    return !this.canPlace(
      this.active.type,
      this.active.rotation,
      this.active.x,
      this.active.y + 1,
    );
  }

  private onGroundedAdjustment(): void {
    if (!this.active) {
      return;
    }
    if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimerMs = 0;
      this.lockResets += 1;
    }
  }

  private spawnNext(): void {
    this.spawnPiece(this.bag.next());
  }

  private spawnPiece(type: PieceType): void {
    const x = 3;
    // Place pieces at the top of the visible playfield (row 20), with 20 buffer rows above for kicks
    const y = type === "I" ? BUFFER_HEIGHT - 1 : BUFFER_HEIGHT;
    const rotation: Rotation = 0;

    if (!this.canPlace(type, rotation, x, y)) {
      this.active = null;
      this.gameOver = true;
      return;
    }

    this.active = { type, rotation, x, y };
    this.gravityTimerMs = 0;
    this.lockTimerMs = 0;
    this.lockResets = 0;
    this.lowestY = y;
    this.lastActionWasRotation = false;
    this.lastKickIndex = 0;
  }

  private lockActivePiece(): void {
    if (!this.active) {
      return;
    }
    const piece = this.active;
    const tSpin = this.detectTSpin(piece);
    const cells = this.getPieceCells(piece.type, piece.rotation, piece.x, piece.y);

    let allAboveVisible = true;
    for (const cell of cells) {
      if (cell.y >= 0 && cell.y < BOARD_HEIGHT && cell.x >= 0 && cell.x < BOARD_WIDTH) {
        this.board[cell.y]![cell.x] = piece.type;
      }
      if (cell.y >= BUFFER_HEIGHT) {
        allAboveVisible = false;
      }
    }

    const cleared = this.clearFullLines();
    this.applyScoring(cleared, tSpin);

    this.holdLocked = false;
    this.active = null;

    // Guideline Lock Out: piece locked completely above the visible playfield
    if (allAboveVisible) {
      this.gameOver = true;
      return;
    }

    this.spawnNext();
  }

  private detectTSpin(piece: ActivePiece): TSpinKind {
    if (piece.type !== "T" || !this.lastActionWasRotation) {
      return "none";
    }
    const cx = piece.x + 1;
    const cy = piece.y + 1;
    const nw = this.isBlocked(cx - 1, cy - 1);
    const ne = this.isBlocked(cx + 1, cy - 1);
    const se = this.isBlocked(cx + 1, cy + 1);
    const sw = this.isBlocked(cx - 1, cy + 1);

    const occupiedCorners = (nw ? 1 : 0) + (ne ? 1 : 0) + (se ? 1 : 0) + (sw ? 1 : 0);
    if (occupiedCorners < 3) {
      return "none";
    }

    let frontOccupied = false;
    if (piece.rotation === 0) {
      frontOccupied = nw && ne;
    } else if (piece.rotation === 1) {
      frontOccupied = ne && se;
    } else if (piece.rotation === 2) {
      frontOccupied = se && sw;
    } else {
      frontOccupied = sw && nw;
    }

    if (frontOccupied || this.lastKickIndex === 4) {
      return "full";
    }
    return "mini";
  }

  private isBlocked(x: number, y: number): boolean {
    if (x < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT) {
      return true;
    }
    if (y < 0) {
      return false;
    }
    return this.board[y]![x] !== null;
  }

  private clearFullLines(): number {
    const remaining: Cell[][] = [];
    let cleared = 0;
    for (let y = 0; y < BOARD_HEIGHT; y++) {
      const row = this.board[y]!;
      const isFull = row.every((cell) => cell !== null);
      if (isFull) {
        cleared += 1;
      } else {
        remaining.push(row);
      }
    }
    while (remaining.length < BOARD_HEIGHT) {
      remaining.unshift(Array<Cell>(BOARD_WIDTH).fill(null));
    }
    this.board = remaining;
    return cleared;
  }

  private applyScoring(cleared: number, tSpin: TSpinKind): void {
    let basePoints = 0;
    let label = "";

    if (tSpin === "full") {
      const table = [400, 800, 1200, 1600];
      basePoints = table[cleared] ?? 0;
      const names = ["T-SPIN", "T-SPIN SINGLE", "T-SPIN DOUBLE", "T-SPIN TRIPLE"];
      label = names[cleared] ?? "T-SPIN";
    } else if (tSpin === "mini") {
      const table = [100, 200, 400];
      basePoints = table[cleared] ?? 0;
      const names = ["T-SPIN MINI", "T-SPIN MINI SINGLE", "T-SPIN MINI DOUBLE"];
      label = names[cleared] ?? "T-SPIN MINI";
    } else {
      const table = [0, 100, 300, 500, 800];
      basePoints = table[cleared] ?? 0;
      const names = ["", "SINGLE", "DOUBLE", "TRIPLE", "TETRIS"];
      label = names[cleared] ?? "";
    }

    const isDifficult = cleared === 4 || (tSpin !== "none" && cleared > 0);
    let appliedB2B = false;

    if (cleared > 0) {
      if (isDifficult) {
        if (this.backToBack) {
          basePoints = Math.floor(basePoints * 1.5);
          appliedB2B = true;
        }
        this.backToBack = true;
      } else {
        this.backToBack = false;
      }
      this.combo += 1;
    } else {
      this.combo = -1;
    }

    const comboPoints = this.combo > 0 ? 50 * this.combo * this.level : 0;
    const totalPoints = basePoints * this.level + comboPoints;

    this.score += totalPoints;
    this.lines += cleared;
    this.level = Math.max(
      this.startLevel,
      Math.floor(this.lines / LINES_PER_LEVEL) + 1,
    );

    if (cleared > 0 || tSpin !== "none") {
      this.clearSeq += 1;
      this.lastClear = {
        id: this.clearSeq,
        lines: cleared,
        tSpin,
        backToBack: appliedB2B,
        combo: this.combo,
        points: totalPoints,
        label: appliedB2B ? `B2B ${label}` : label,
      };
    }
  }

  private computeGhostY(piece: ActivePiece): number {
    let y = piece.y;
    while (this.canPlace(piece.type, piece.rotation, piece.x, y + 1)) {
      y += 1;
    }
    return y;
  }

  private canPlace(type: PieceType, rotation: Rotation, x: number, y: number): boolean {
    const cells = this.getPieceCells(type, rotation, x, y);
    for (const cell of cells) {
      if (cell.x < 0 || cell.x >= BOARD_WIDTH || cell.y >= BOARD_HEIGHT) {
        return false;
      }
      if (cell.y >= 0 && this.board[cell.y]![cell.x] !== null) {
        return false;
      }
    }
    return true;
  }

  private getPieceCells(type: PieceType, rotation: Rotation, x: number, y: number): Point[] {
    return PIECE_SHAPES[type][rotation].map((p) => ({
      x: x + p.x,
      y: y + p.y,
    }));
  }
}
