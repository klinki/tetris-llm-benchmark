import { cells, kicks, nextRotation, PIECE_TYPES, Piece, PieceType, Point, spawn } from './pieces.js';

export const WIDTH = 10;
export const HEIGHT = 20;
export type Cell = PieceType | null;
export type Status = 'playing' | 'paused' | 'over';

export interface GameEvents {
  change: () => void;
  lines: (count: number) => void;
  gameOver: () => void;
}

/** Seeded generator makes randomizer behavior reproducible in tests and replays. */
export class Random {
  private state: number;
  constructor(seed = (Math.random() * 0xffffffff) >>> 0) { this.state = seed || 1; }
  next(): number {
    let x = this.state;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 0x100000000;
  }
}

export class Game {
  board: Cell[][] = [];
  active: Piece | null = null;
  hold: PieceType | null = null;
  queue: PieceType[] = [];
  status: Status = 'playing';
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  lastClear = '';
  elapsed = 0;
  onEvent: (event: 'change' | 'lines' | 'gameOver', count?: number) => void = () => {};

  private random: Random;
  private dropTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lastAction: 'move' | 'rotate' | null = null;
  private grounded = false;

  constructor(seed?: number) {
    this.random = new Random(seed);
    this.restart();
  }

  restart(): void {
    this.board = Array.from({ length: HEIGHT }, () => Array<Cell>(WIDTH).fill(null));
    this.queue = [];
    this.active = null;
    this.hold = null;
    this.status = 'playing';
    this.score = this.lines = this.level = 0;
    this.combo = -1;
    this.backToBack = false;
    this.lastClear = '';
    this.elapsed = 0;
    this.dropTimer = this.lockTimer = 0;
    this.refill();
    this.spawn();
    this.emit();
  }

  togglePause(): void {
    if (this.status === 'over') return;
    this.status = this.status === 'paused' ? 'playing' : 'paused';
    this.emit();
  }

  private refill(): void {
    while (this.queue.length < 14) {
      const bag = [...PIECE_TYPES];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random.next() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      this.queue.push(...bag);
    }
  }

  private spawn(type?: PieceType): void {
    this.refill();
    const next = type ?? this.queue.shift()!;
    this.active = spawn(next);
    this.dropTimer = this.lockTimer = this.lockResets = 0;
    this.grounded = false;
    this.lastAction = null;
    this.refill();
    if (this.collides(this.active)) {
      this.status = 'over';
      this.active = null;
      this.onEvent('gameOver');
    }
  }

  collides(piece: Piece): boolean {
    return cells(piece).some(({ x, y }) =>
      x < 0 || x >= WIDTH || y >= HEIGHT || (y >= 0 && this.board[y][x] !== null));
  }

  private emit(): void { this.onEvent('change'); }

  private resetLock(): void {
    if (this.lockResets < 15) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  move(dx: number): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    const moved = { ...this.active, x: this.active.x + dx };
    if (this.collides(moved)) return false;
    this.active = moved;
    this.lastAction = 'move';
    this.resetLock();
    this.emit();
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    const from = this.active.rotation;
    const to = nextRotation(from, direction);
    for (const kick of kicks(this.active.type, from, to)) {
      const rotated: Piece = { ...this.active, rotation: to, x: this.active.x + kick.x, y: this.active.y + kick.y };
      if (!this.collides(rotated)) {
        this.active = rotated;
        this.lastAction = 'rotate';
        this.resetLock();
        this.emit();
        return true;
      }
    }
    return false;
  }

  holdPiece(): void {
    if (this.status !== 'playing' || !this.active) return;
    const current = this.active.type;
    const previous = this.hold;
    this.hold = current;
    this.spawn(previous ?? undefined);
    this.emit();
  }

  private resting(): boolean {
    return !!this.active && this.collides({ ...this.active, y: this.active.y + 1 });
  }

  private stepDown(soft = false): boolean {
    if (!this.active) return false;
    const moved = { ...this.active, y: this.active.y + 1 };
    if (this.collides(moved)) return false;
    this.active = moved;
    this.lastAction = null;
    this.lockTimer = 0;
    if (soft) this.score++;
    this.emit();
    return true;
  }

  softDrop(): void {
    if (this.status === 'playing') this.stepDown(true);
  }

  ghost(): Piece | null {
    if (!this.active) return null;
    let piece = { ...this.active };
    while (!this.collides({ ...piece, y: piece.y + 1 })) piece = { ...piece, y: piece.y + 1 };
    return piece;
  }

  hardDrop(): void {
    if (this.status !== 'playing' || !this.active) return;
    let distance = 0;
    while (this.stepDown()) distance++;
    this.score += distance * 2;
    this.lockPiece();
  }

  tick(deltaMs: number): void {
    if (this.status !== 'playing' || !this.active) return;
    // Avoid huge jumps after a background tab resumes.
    const dt = Math.min(deltaMs, 250);
    this.elapsed += dt;
    const interval = Math.max(1000 / 60, 1000 * Math.pow(0.8 - (this.level - 1) * 0.007, this.level - 1));
    this.dropTimer += dt;
    while (this.dropTimer >= interval) {
      this.dropTimer -= interval;
      if (!this.stepDown()) break;
    }
    const grounded = this.resting();
    if (grounded) {
      this.lockTimer += dt;
      if (this.lockTimer >= 500) this.lockPiece();
    } else {
      this.lockTimer = 0;
    }
    this.grounded = grounded;
  }

  /** The three occupied corners adjacent to a T piece's rotation center. */
  private isTSpin(): boolean {
    if (!this.active || this.active.type !== 'T' || this.lastAction !== 'rotate') return false;
    const cx = this.active.x + 1;
    const cy = this.active.y + 1;
    const occupied = (x: number, y: number) => x < 0 || x >= WIDTH || y >= HEIGHT || (y >= 0 && this.board[y][x] !== null);
    return [occupied(cx-1,cy-1), occupied(cx+1,cy-1), occupied(cx-1,cy+1), occupied(cx+1,cy+1)]
      .filter(Boolean).length >= 3;
  }

  private lockPiece(): void {
    if (!this.active || this.status !== 'playing') return;
    const piece = this.active;
    const tSpin = this.isTSpin();
    let aboveBoard = false;
    for (const { x, y } of cells(piece)) {
      if (y < 0) aboveBoard = true;
      else this.board[y][x] = piece.type;
    }
    this.active = null;
    if (aboveBoard) {
      this.status = 'over';
      this.onEvent('gameOver');
      this.emit();
      return;
    }
    const full = this.board.filter(row => row.every(cell => cell !== null));
    const cleared = full.length;
    if (cleared) {
      for (let i = this.board.length - 1; i >= 0; i--) {
        if (this.board[i].every(cell => cell !== null)) this.board.splice(i, 1);
      }
      while (this.board.length < HEIGHT) this.board.unshift(Array<Cell>(WIDTH).fill(null));
      const difficult = cleared === 4 || (tSpin && cleared > 0);
      const base = tSpin
        ? [0, 400, 800, 1200, 1600][cleared] ?? 0
        : [0, 100, 300, 500, 800][cleared];
      const b2bBonus = difficult && this.backToBack ? Math.floor(base / 2) : 0;
      this.combo++;
      const comboBonus = this.combo > 0 ? this.combo * 50 * this.level : 0;
      this.score += (base + b2bBonus) * this.level + comboBonus;
      this.backToBack = difficult;
      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;
      this.lastClear = `${tSpin ? 'T-SPIN ' : ''}${['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'][cleared]}${b2bBonus ? ' · B2B' : ''}${this.combo > 0 ? ` · ${this.combo} COMBO` : ''}`;
      this.onEvent('lines', cleared);
    } else {
      this.combo = -1;
      this.lastClear = '';
    }
    this.spawn();
    this.emit();
  }
}
