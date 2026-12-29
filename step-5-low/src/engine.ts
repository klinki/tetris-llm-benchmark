import { ActivePiece, Cell, COLS, Point, PieceType, ROWS, KICKS_I, KICKS_JLSTZ, blocks, emptyBoard } from './pieces.js';

export interface GameState {
  board: Cell[][];
  active: ActivePiece | null;
  next: PieceType[];
  hold: PieceType | null;
  canHold: boolean;
  score: number;
  lines: number;
  level: number;
  combo: number;
  backToBack: boolean;
  status: 'playing' | 'gameover' | 'paused';
  lastClear: string;
}

export interface GameEvents {
  onLock?: (piece: ActivePiece) => void;
  onClear?: (rows: number[], count: number) => void;
  onGameOver?: () => void;
  onHold?: () => void;
  onLevelUp?: (level: number) => void;
}

const LINE_SCORES = [0, 100, 300, 500, 800];
const TYPES: PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

/** Guideline gravity in seconds per row (level 1 starts at one second). */
export function gravityForLevel(level: number): number {
  const n = Math.min(Math.max(1, level), 21);
  return Math.pow(0.8 - (n - 1) * 0.007, n - 1);
}

export class TetrisGame {
  board: Cell[][] = emptyBoard();
  active: ActivePiece | null = null;
  next: PieceType[] = [];
  hold: PieceType | null = null;
  canHold = true;
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  status: GameState['status'] = 'playing';
  lastClear = '';
  private bag: PieceType[] = [];
  private gravityClock = 0;
  private lockClock = 0;
  private lockResets = 0;
  private events: GameEvents;

  constructor(events: GameEvents = {}, random: () => number = Math.random) {
    this.events = events;
    this.random = random;
    this.fillQueue();
    this.spawn();
  }

  private random: () => number;

  private draw(): PieceType {
    if (!this.bag.length) {
      this.bag = [...TYPES];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j]!, this.bag[i]!];
      }
    }
    return this.bag.pop()!;
  }

  private fillQueue(): void {
    while (this.next.length < 5) this.next.push(this.draw());
  }

  snapshot(): GameState {
    return {
      board: this.board.map(row => [...row]), active: this.active ? { ...this.active } : null,
      next: [...this.next], hold: this.hold, canHold: this.canHold,
      score: this.score, lines: this.lines, level: this.level,
      combo: this.combo, backToBack: this.backToBack, status: this.status, lastClear: this.lastClear,
    };
  }

  collides(piece: ActivePiece): boolean {
    for (const { x, y } of blocks(piece)) {
      if (x < 0 || x >= COLS || y >= ROWS) return true;
      if (y >= 0 && this.board[y]![x]) return true;
    }
    return false;
  }

  private spawn(type?: PieceType): void {
    if (!type) {
      type = this.next.shift()!;
      this.fillQueue();
    }
    const active: ActivePiece = { type, rotation: 0, x: 3, y: type === 'I' ? -1 : -1 };
    this.active = active;
    this.rotationSinceGrounding = false;
    this.gravityClock = 0;
    this.lockClock = 0;
    this.lockResets = 0;
    if (this.collides(active)) {
      this.status = 'gameover';
      this.active = null;
      this.events.onGameOver?.();
    }
  }

  private rotationSinceGrounding = false;

  private grounded(): boolean {
    return !!this.active && this.collides({ ...this.active, y: this.active.y + 1 });
  }

  private resetLock(): void {
    // Guideline move reset: at most 15 successful move/rotate resets per piece.
    if (this.grounded() && this.lockResets < 15) {
      this.lockClock = 0;
      this.lockResets++;
    }
  }

  move(dx: number): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    const candidate = { ...this.active, x: this.active.x + dx };
    if (this.collides(candidate)) return false;
    this.active = candidate;
    this.rotationSinceGrounding = false;
    this.resetLock();
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    if (this.active.type === 'O') return true;
    const from = this.active.rotation;
    const to = (from + direction + 4) % 4;
    const table = this.active.type === 'I' ? KICKS_I : KICKS_JLSTZ;
    for (const offset of table[`${from}>${to}`]!) {
      const candidate = {
        ...this.active, rotation: to,
        x: this.active.x + offset.x, y: this.active.y - offset.y,
      };
      if (!this.collides(candidate)) {
        this.active = candidate;
        this.rotationSinceGrounding = true;
        this.resetLock();
        return true;
      }
    }
    return false;
  }

  softDrop(): void {
    if (this.status !== 'playing' || !this.active) return;
    if (!this.collides({ ...this.active, y: this.active.y + 1 })) {
      this.active.y++;
      this.rotationSinceGrounding = false;
      this.score++;
      this.gravityClock = 0;
      this.lockClock = 0;
    }
  }

  ghostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (!this.collides({ ...this.active, y: y + 1 })) y++;
    return y;
  }

  hardDrop(): void {
    if (this.status !== 'playing' || !this.active) return;
    const y = this.ghostY();
    this.score += 2 * (y - this.active.y);
    this.active.y = y;
    this.lock();
  }

  holdPiece(): void {
    if (this.status !== 'playing' || !this.active || !this.canHold) return;
    const current = this.active.type;
    if (this.hold) {
      const previous = this.hold;
      this.hold = current;
      this.spawn(previous);
    } else {
      this.hold = current;
      this.spawn();
    }
    this.canHold = false;
    this.events.onHold?.();
  }

  togglePause(): void {
    if (this.status === 'gameover') return;
    this.status = this.status === 'paused' ? 'playing' : 'paused';
  }

  restart(): void {
    this.board = emptyBoard();
    this.next = [];
    this.bag = [];
    this.hold = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.lastClear = '';
    this.status = 'playing';
    this.fillQueue();
    this.spawn();
  }

  /** Advance gravity and lock delay. `elapsed` is in milliseconds. */
  update(elapsed: number): void {
    if (this.status !== 'playing' || !this.active) return;
    const dt = Math.min(Math.max(elapsed, 0), 1000);
    this.gravityClock += dt;
    const interval = gravityForLevel(this.level) * 1000;
    while (this.gravityClock >= interval && this.status === 'playing') {
      this.gravityClock -= interval;
      if (!this.collides({ ...this.active, y: this.active.y + 1 })) {
        this.active.y++;
        this.rotationSinceGrounding = false;
      }
    }
    if (this.grounded()) {
      this.lockClock += dt;
      if (this.lockClock >= 500) this.lock();
    } else {
      this.lockClock = 0;
    }
  }

  private isTSpin(piece: ActivePiece): boolean {
    // Three corners around the T center are occupied for a proper T-spin.
    if (!this.rotationSinceGrounding) return false;
    const cx = piece.x + 1;
    const cy = piece.y + 1;
    const corners = [[-1,-1],[1,-1],[-1,1],[1,1]];
    let occupied = 0;
    for (const [dx, dy] of corners) {
      const x = cx + dx!, y = cy + dy!;
      if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && this.board[y]![x])) occupied++;
    }
    return occupied >= 3;
  }

  private lock(): void {
    if (!this.active || this.status !== 'playing') return;
    const piece = this.active;
    this.events.onLock?.(piece);
    let aboveField = false;
    for (const { x, y } of blocks(piece)) {
      if (y < 0) aboveField = true;
      else this.board[y]![x] = piece.type;
    }
    const full: number[] = [];
    for (let y = 0; y < ROWS; y++) if (this.board[y]!.every(cell => cell !== null)) full.push(y);
    const tSpin = this.isTSpin(piece);
    if (full.length) {
      this.board = this.board.filter((_, y) => !full.includes(y));
      while (this.board.length < ROWS) this.board.unshift(Array<Cell>(COLS).fill(null));
      this.combo++;
      const difficult = full.length === 4 || (tSpin && full.length > 0);
      const label = tSpin ? `T-Spin ${['', 'Single', 'Double', 'Triple'][full.length] ?? ''}`.trim()
        : ['', 'Single', 'Double', 'Triple', 'Tetris'][full.length]!;
      this.lastClear = difficult && this.backToBack ? `${label} B2B` : label;
      let base = LINE_SCORES[full.length]!;
      if (tSpin) base = [400, 800, 1200, 1600][full.length]!;
      const multiplier = difficult && this.backToBack ? 1.5 : 1;
      this.score += Math.floor(base * multiplier * this.level);
      this.score += Math.max(0, this.combo) * 50 * this.level;
      this.backToBack = difficult;
      this.lines += full.length;
      const newLevel = Math.floor(this.lines / 10) + 1;
      if (newLevel > this.level) {
        this.level = newLevel;
        this.events.onLevelUp?.(newLevel);
      }
      this.events.onClear?.(full, full.length);
    } else {
      this.combo = -1;
      this.lastClear = '';
      this.backToBack = false;
    }
    if (aboveField) {
      this.status = 'gameover';
      this.active = null;
      this.events.onGameOver?.();
      return;
    }
    this.canHold = true;
    this.spawn();
  }
}
