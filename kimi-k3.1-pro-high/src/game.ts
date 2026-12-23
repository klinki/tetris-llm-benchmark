import {
  BOARD_COLUMNS,
  BOARD_ROWS,
  HIDDEN_ROWS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_COUNT,
} from './constants.js';
import { pieceCells, rotationKicks, SPAWN_X, SPAWN_Y } from './pieces.js';
import { SevenBag } from './randomizer.js';
import type { ActivePiece, Board, Cell, PieceType, Rotation } from './types.js';

type TSpin = 'none' | 'mini' | 'full';

function emptyRow(): Cell[] {
  return Array<Cell>(BOARD_COLUMNS).fill(null);
}

function emptyBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, emptyRow);
}

export class Game {
  board: Board = [];
  active: ActivePiece | null = null;
  queue: PieceType[] = [];
  held: PieceType | null = null;
  canHold = true;
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;
  lastAction = '';

  private randomizer: SevenBag;
  private dropAccumulator = 0;
  private lockElapsed = 0;
  private lockResets = 0;
  private lastRotationKick: number | null = null;

  constructor(private readonly random: () => number = Math.random) {
    this.randomizer = new SevenBag(random);
    this.restart();
  }

  restart(): void {
    this.randomizer = new SevenBag(this.random);
    this.board = emptyBoard();
    this.active = null;
    this.queue = [];
    this.held = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.lastAction = '';
    this.dropAccumulator = 0;
    this.spawn();
  }

  get gravityInterval(): number {
    const base = Math.max(0.05, 0.8 - (this.level - 1) * 0.007);
    return base ** (this.level - 1) * 1000;
  }

  update(deltaMs: number): void {
    if (this.gameOver || !this.active || deltaMs <= 0) return;

    this.dropAccumulator += deltaMs;
    while (this.dropAccumulator >= this.gravityInterval) {
      this.dropAccumulator -= this.gravityInterval;
      if (!this.moveDown(false)) {
        this.dropAccumulator = 0;
        break;
      }
    }

    if (!this.active) return;
    if (this.isGrounded()) {
      this.lockElapsed += deltaMs;
      if (this.lockElapsed >= LOCK_DELAY_MS) this.lockActive();
    } else {
      this.lockElapsed = 0;
    }
  }

  moveHorizontal(direction: -1 | 1): boolean {
    if (this.gameOver || !this.active) return false;
    const candidate = { ...this.active, x: this.active.x + direction };
    if (!this.isValid(candidate)) return false;

    this.active.x = candidate.x;
    this.lastRotationKick = null;
    this.afterManualMovement();
    return true;
  }

  rotate(direction: -1 | 1): boolean {
    if (this.gameOver || !this.active) return false;
    const from = this.active.rotation;
    const to = ((from + direction + 4) % 4) as Rotation;
    const kicks = rotationKicks(this.active.type, from, to);

    for (let index = 0; index < kicks.length; index += 1) {
      const kick = kicks[index]!;
      const candidate: ActivePiece = {
        ...this.active,
        rotation: to,
        x: this.active.x + kick.x,
        y: this.active.y + kick.y,
      };
      if (!this.isValid(candidate)) continue;

      this.active = candidate;
      this.lastRotationKick = index;
      this.afterManualMovement();
      return true;
    }

    return false;
  }

  softDrop(): boolean {
    if (this.gameOver) return false;
    return this.moveDown(true);
  }

  hardDrop(): number {
    if (this.gameOver || !this.active) return 0;
    let distance = 0;
    while (this.isValid({ ...this.active, y: this.active.y + 1 })) {
      this.active.y += 1;
      distance += 1;
    }

    this.score += distance * 2;
    this.lockElapsed = 0;
    this.lockActive();
    return distance;
  }

  holdPiece(): boolean {
    if (this.gameOver || !this.active || !this.canHold) return false;
    const outgoing = this.active.type;

    if (this.held === null) {
      this.held = outgoing;
      this.spawn();
    } else {
      const incoming = this.held;
      this.held = outgoing;
      this.spawn(incoming);
    }

    this.canHold = false;
    return true;
  }

  getGhostPiece(): ActivePiece | null {
    if (!this.active) return null;
    const ghost = { ...this.active };
    while (this.isValid({ ...ghost, y: ghost.y + 1 })) ghost.y += 1;
    return ghost;
  }

  private spawn(forcedType?: PieceType): void {
    this.fillQueue();
    const type = forcedType ?? this.queue.shift()!;
    this.fillQueue();
    this.active = { type, rotation: 0, x: SPAWN_X, y: SPAWN_Y };
    this.dropAccumulator = 0;
    this.lockElapsed = 0;
    this.lockResets = 0;
    this.lastRotationKick = null;

    if (!this.isValid(this.active)) this.gameOver = true;
  }

  private fillQueue(): void {
    while (this.queue.length < NEXT_COUNT) this.queue.push(this.randomizer.next());
  }

  private isValid(piece: ActivePiece): boolean {
    return pieceCells(piece).every(({ x, y }) => {
      if (x < 0 || x >= BOARD_COLUMNS || y >= BOARD_ROWS) return false;
      return y < 0 || this.board[y]![x] === null;
    });
  }

  private isGrounded(): boolean {
    return this.active !== null && !this.isValid({ ...this.active, y: this.active.y + 1 });
  }

  private moveDown(scored: boolean): boolean {
    if (!this.active || !this.isValid({ ...this.active, y: this.active.y + 1 })) return false;
    this.active.y += 1;
    this.lockElapsed = 0;
    if (scored) this.score += 1;
    return true;
  }

  private afterManualMovement(): void {
    if (this.isGrounded()) {
      if (this.lockResets < MAX_LOCK_RESETS) {
        this.lockElapsed = 0;
        this.lockResets += 1;
      }
    } else {
      this.lockElapsed = 0;
    }
  }

  private lockActive(): void {
    if (!this.active) return;
    const piece = this.active;
    let entirelyHidden = true;

    for (const { x, y } of pieceCells(piece)) {
      if (y < 0) {
        this.gameOver = true;
        continue;
      }
      this.board[y]![x] = piece.type;
      if (y >= HIDDEN_ROWS) entirelyHidden = false;
    }

    if (entirelyHidden) this.gameOver = true;
    const tSpin = this.detectTSpin(piece);
    const cleared = this.clearLines();
    this.applyLockScore(tSpin, cleared);

    this.active = null;
    this.canHold = true;
    this.lastRotationKick = null;
    if (!this.gameOver) this.spawn();
  }

  private detectTSpin(piece: ActivePiece): TSpin {
    if (piece.type !== 'T' || this.lastRotationKick === null) return 'none';
    const centerX = piece.x + 1;
    const centerY = piece.y + 1;
    const corners = [
      { x: centerX - 1, y: centerY - 1 },
      { x: centerX + 1, y: centerY - 1 },
      { x: centerX - 1, y: centerY + 1 },
      { x: centerX + 1, y: centerY + 1 },
    ];
    const occupied = corners.map(({ x, y }) => (
      x < 0 || x >= BOARD_COLUMNS || y < 0 || y >= BOARD_ROWS || this.board[y]![x] !== null
    ));
    if (occupied.filter(Boolean).length < 3) return 'none';

    const frontCorners: Record<Rotation, number[]> = {
      0: [0, 1],
      1: [1, 3],
      2: [2, 3],
      3: [0, 2],
    };
    const frontCount = frontCorners[piece.rotation].filter((index) => occupied[index]).length;
    return frontCount === 2 || this.lastRotationKick === 4 ? 'full' : 'mini';
  }

  private clearLines(): number {
    const remaining = this.board.filter((row) => row.some((cell) => cell === null));
    const cleared = BOARD_ROWS - remaining.length;
    this.board = remaining;
    while (this.board.length < BOARD_ROWS) this.board.unshift(emptyRow());
    return cleared;
  }

  private applyLockScore(tSpin: TSpin, cleared: number): void {
    const level = this.level;
    const wasBackToBack = this.backToBack;
    const difficult = cleared === 4 || (tSpin !== 'none' && cleared > 0);
    let base = 0;

    if (tSpin === 'full') {
      base = [400, 800, 1200, 1600][cleared] ?? 0;
      this.lastAction = cleared > 0 ? `T-spin ${['', 'single', 'double', 'triple'][cleared]}` : 'T-spin';
    } else if (tSpin === 'mini') {
      base = [100, 200, 400][cleared] ?? 0;
      this.lastAction = cleared > 0 ? `Mini T-spin ${['', 'single', 'double'][cleared]}` : 'Mini T-spin';
    } else {
      base = [0, 100, 300, 500, 800][cleared] ?? 0;
      this.lastAction = ['', 'Single', 'Double', 'Triple', 'Tetris'][cleared] ?? '';
    }

    let points = base * level;
    if (difficult && wasBackToBack) points = Math.floor(points * 1.5);

    if (cleared > 0) {
      this.combo += 1;
      if (this.combo > 0) points += 50 * this.combo * level;
      if (this.board.every((row) => row.every((cell) => cell === null))) {
        const perfectClear = [0, 800, 1200, 1800, cleared === 4 && wasBackToBack ? 3200 : 2000];
        points += (perfectClear[cleared] ?? 0) * level;
        this.lastAction = `Perfect clear ${this.lastAction.toLowerCase()}`.trim();
      }
      this.backToBack = difficult;
      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;
    } else {
      this.combo = -1;
    }

    this.score += points;
  }
}
