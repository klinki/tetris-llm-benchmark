import { Bag, type Random } from './bag.js';
import { Board, BOARD_HEIGHT, BOARD_WIDTH } from './board.js';
import { kicks as kicksFor, matrixSize, ROTATIONS, type Matrix, type PieceType } from './pieces.js';

export interface ActivePiece {
  type: PieceType;
  matrix: Matrix;
  rotation: number;
  x: number;
  y: number;
}

export interface GameOptions {
  width?: number;
  height?: number;
  random?: Random;
  lockDelay?: number;
  nextCount?: number;
}

type LastAction = 'spawn' | 'move' | 'rotate' | 'drop';

const MAX_LOCK_RESETS = 15;
const SOFT_DROP_INTERVAL = 50;
const LINE_SCORES = [0, 100, 300, 500, 800] as const;

export class Game {
  readonly board: Board;
  readonly nextCount: number;
  readonly lockDelay: number;

  active: ActivePiece | null = null;
  holdType: PieceType | null = null;
  canHold = true;
  nextQueue: PieceType[] = [];
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;
  softDrop = false;

  private readonly bag: Bag;
  private lockTimer = 0;
  private lockResets = 0;
  private gravityAccumulator = 0;
  private lastAction: LastAction = 'spawn';

  constructor(options: GameOptions = {}) {
    this.board = new Board(options.width ?? BOARD_WIDTH, options.height ?? BOARD_HEIGHT);
    this.bag = new Bag(options.random ?? Math.random);
    this.lockDelay = options.lockDelay ?? 500;
    this.nextCount = options.nextCount ?? 5;
    this.reset();
  }

  reset(): void {
    this.board.reset();
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.holdType = null;
    this.canHold = true;
    this.active = null;
    this.nextQueue = [];
    this.softDrop = false;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.gravityAccumulator = 0;
    while (this.nextQueue.length < this.nextCount) this.nextQueue.push(this.bag.next());
    this.spawnNext();
  }

  setSoftDrop(enabled: boolean): void {
    this.softDrop = enabled;
  }

  update(dt: number): void {
    if (this.gameOver || !this.active) return;

    if (this.isGrounded()) {
      this.lockTimer += dt;
      if (this.lockTimer >= this.lockDelay) this.lockActive();
      return;
    }

    this.lockTimer = 0;
    this.lockResets = 0;
    this.gravityAccumulator += dt;
    const interval = this.softDrop ? Math.min(SOFT_DROP_INTERVAL, this.gravityInterval()) : this.gravityInterval();

    while (this.gravityAccumulator >= interval) {
      this.gravityAccumulator -= interval;
      if (!this.moveDown()) break;
    }
  }

  /** Gravity delay in milliseconds for the current level (Guideline formula). */
  gravityInterval(): number {
    const level = Math.min(this.level, 20);
    const seconds = Math.pow(0.8 - (level - 1) * 0.007, level - 1);
    return Math.max(1, seconds * 1000);
  }

  moveLeft(): boolean {
    return this.move(-1);
  }

  moveRight(): boolean {
    return this.move(1);
  }

  private move(dx: number): boolean {
    const piece = this.active;
    if (this.gameOver || !piece) return false;
    if (this.board.collides(piece.matrix, piece.x + dx, piece.y)) return false;
    piece.x += dx;
    this.lastAction = 'move';
    this.resetLockDelay();
    return true;
  }

  /** dir = 1 rotates clockwise, dir = -1 counter-clockwise. */
  rotate(dir: 1 | -1): boolean {
    const piece = this.active;
    if (this.gameOver || !piece) return false;
    const from = piece.rotation;
    const to = (from + (dir === 1 ? 1 : 3)) % 4;
    const matrix = ROTATIONS[piece.type][to]!;
    const kicks = kicksFor(piece.type, from, to);

    for (const [kx, ky] of kicks) {
      const x = piece.x + kx;
      const y = piece.y - ky; // SRS y is up, the board is down
      if (!this.board.collides(matrix, x, y)) {
        piece.matrix = matrix;
        piece.rotation = to;
        piece.x = x;
        piece.y = y;
        this.lastAction = 'rotate';
        this.resetLockDelay();
        return true;
      }
    }
    return false;
  }

  hardDrop(): void {
    const piece = this.active;
    if (this.gameOver || !piece) return;
    let distance = 0;
    while (!this.board.collides(piece.matrix, piece.x, piece.y + 1)) {
      piece.y++;
      distance++;
    }
    this.score += distance * 2;
    this.lastAction = 'drop';
    this.lockActive();
  }

  hold(): boolean {
    const piece = this.active;
    if (this.gameOver || !piece || !this.canHold) return false;
    const current = piece.type;
    if (this.holdType === null) {
      this.holdType = current;
      this.spawnNext();
    } else {
      const swapped = this.holdType;
      this.holdType = current;
      this.spawn(swapped);
    }
    this.canHold = false;
    return true;
  }

  ghostY(): number {
    const piece = this.active;
    if (!piece) return 0;
    let y = piece.y;
    while (!this.board.collides(piece.matrix, piece.x, y + 1)) y++;
    return y;
  }

  private spawnNext(): void {
    const type = this.nextQueue.shift()!;
    this.nextQueue.push(this.bag.next());
    this.spawn(type);
  }

  private spawn(type: PieceType): void {
    const matrix = ROTATIONS[type][0]!;
    const x = Math.floor((this.board.width - matrixSize(type)) / 2);
    this.active = { type, matrix, rotation: 0, x, y: 0 };
    this.lastAction = 'spawn';
    this.lockTimer = 0;
    this.lockResets = 0;
    this.gravityAccumulator = 0;
    if (this.board.collides(matrix, x, 0)) {
      this.gameOver = true;
      this.active = null;
    }
  }

  private isGrounded(): boolean {
    const piece = this.active;
    return !piece || this.board.collides(piece.matrix, piece.x, piece.y + 1);
  }

  private moveDown(): boolean {
    const piece = this.active;
    if (!piece || this.board.collides(piece.matrix, piece.x, piece.y + 1)) return false;
    piece.y++;
    this.lastAction = 'drop';
    if (this.softDrop) this.score += 1;
    return true;
  }

  private resetLockDelay(): void {
    if (!this.isGrounded()) {
      this.lockTimer = 0;
      this.lockResets = 0;
      return;
    }
    if (this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private lockActive(): void {
    const piece = this.active;
    if (!piece) return;

    const tspin = this.isTSpin();
    const { cleared, above } = this.board.lock(piece.matrix, piece.x, piece.y, piece.type);
    this.applyClear(cleared.length, tspin);

    if (above) {
      this.gameOver = true;
      this.active = null;
      return;
    }

    this.canHold = true;
    this.spawnNext();
  }

  private isTSpin(): boolean {
    const piece = this.active;
    if (!piece || piece.type !== 'T' || this.lastAction !== 'rotate') return false;
    let occupied = 0;
    for (const cx of [piece.x, piece.x + 2]) {
      for (const cy of [piece.y, piece.y + 2]) {
        if (this.board.isOccupied(cx, cy)) occupied++;
      }
    }
    return occupied >= 3;
  }

  private applyClear(count: number, tspin: boolean): void {
    let base = 0;
    if (tspin) {
      base = count === 0 ? 400 : count === 1 ? 800 : count === 2 ? 1200 : 1600;
    } else {
      base = LINE_SCORES[count] ?? 0;
    }

    const difficult = tspin || count === 4;
    if (count > 0 || tspin) {
      if (difficult && this.backToBack) base = Math.floor(base * 1.5);
      if (difficult) this.backToBack = true;
      else if (count > 0) this.backToBack = false;

      this.combo++;
      if (this.combo > 0) base += 50 * this.combo;
      this.score += base * this.level;
    } else {
      this.combo = -1;
    }

    if (count > 0) {
      this.lines += count;
      this.level = Math.floor(this.lines / 10) + 1;
    }
  }
}
