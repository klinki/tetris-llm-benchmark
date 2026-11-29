import { BagRandomizer, PIECE_SHAPES, getWallKicks } from './pieces.js';
import type { ActivePiece, Cell, GameConfig, GameSnapshot, PieceType, Point, Rotation } from './types.js';

export const BOARD_WIDTH = 10;
export const VISIBLE_HEIGHT = 20;
export const BUFFER_HEIGHT = 20;
export const BOARD_HEIGHT = VISIBLE_HEIGHT + BUFFER_HEIGHT;

export const NEXT_QUEUE_SIZE = 5;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_MULTIPLIER = 20;

export class TetrisGame {
  private board: Cell[][] = [];
  private active: ActivePiece | null = null;
  private hold: PieceType | null = null;
  private canHold = true;
  private queue: PieceType[] = [];
  private randomizer: BagRandomizer;
  private readonly rng: () => number;

  private score = 0;
  private level = 1;
  private lines = 0;
  private combo = -1;
  private backToBack = false;
  private gameOver = false;
  private lastAction = '';

  private gravityAccumMs = 0;
  private lockDelayMs = 0;
  private lockResets = 0;
  private softDropping = false;
  private lastMoveWasRotation = false;

  constructor(config: GameConfig = {}) {
    this.rng = config.rng ?? Math.random;
    this.randomizer = new BagRandomizer(this.rng);
    this.reset();
  }

  reset(): void {
    this.board = Array.from({ length: BOARD_HEIGHT }, () =>
      Array<Cell>(BOARD_WIDTH).fill(null)
    );
    this.randomizer = new BagRandomizer(this.rng);
    this.queue = [];
    this.fillQueue();

    this.hold = null;
    this.canHold = true;
    this.score = 0;
    this.level = 1;
    this.lines = 0;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.lastAction = '';

    this.gravityAccumMs = 0;
    this.lockDelayMs = 0;
    this.lockResets = 0;
    this.softDropping = false;
    this.lastMoveWasRotation = false;

    this.spawnNext();
  }

  /** Guideline gravity: seconds per row = (0.8 - (level - 1) * 0.007)^(level - 1). */
  getGravityMs(): number {
    const lvl = Math.min(this.level, 20);
    const seconds = Math.pow(0.8 - (lvl - 1) * 0.007, lvl - 1);
    return Math.max(16, seconds * 1000);
  }

  setSoftDrop(enabled: boolean): void {
    this.softDropping = enabled;
  }

  /** Advances gravity and lock delay timers by dtMs milliseconds. */
  tick(dtMs: number): void {
    if (this.gameOver || !this.active || dtMs <= 0) {
      return;
    }

    const baseInterval = this.getGravityMs();
    const interval = this.softDropping
      ? Math.min(baseInterval / SOFT_DROP_MULTIPLIER, 50)
      : baseInterval;

    if (this.isOnGround()) {
      this.gravityAccumMs = 0;
      this.lockDelayMs += dtMs;
      if (this.lockDelayMs >= LOCK_DELAY_MS) {
        this.lockPiece();
      }
      return;
    }

    this.lockDelayMs = 0;
    this.gravityAccumMs += dtMs;

    while (this.gravityAccumMs >= interval) {
      this.gravityAccumMs -= interval;
      if (this.tryMove(0, 1)) {
        if (this.softDropping) {
          this.score += 1;
        }
        this.lastMoveWasRotation = false;
      } else {
        this.gravityAccumMs = 0;
        break;
      }
    }
  }

  moveLeft(): boolean {
    return this.moveHorizontal(-1);
  }

  moveRight(): boolean {
    return this.moveHorizontal(1);
  }

  private moveHorizontal(dx: number): boolean {
    if (this.gameOver || !this.active) {
      return false;
    }
    if (this.tryMove(dx, 0)) {
      this.lastMoveWasRotation = false;
      this.onGroundedManipulation();
      return true;
    }
    return false;
  }

  softDropStep(): boolean {
    if (this.gameOver || !this.active) {
      return false;
    }
    if (this.tryMove(0, 1)) {
      this.score += 1;
      this.lastMoveWasRotation = false;
      return true;
    }
    return false;
  }

  rotateCW(): boolean {
    return this.rotate(1);
  }

  rotateCCW(): boolean {
    return this.rotate(-1);
  }

  private rotate(dir: 1 | -1): boolean {
    if (this.gameOver || !this.active) {
      return false;
    }

    const from = this.active.rotation;
    const to = ((from + dir + 4) % 4) as Rotation;
    const kicks = getWallKicks(this.active.type, from, to);

    for (const kick of kicks) {
      const candidate: ActivePiece = {
        type: this.active.type,
        rotation: to,
        x: this.active.x + kick.x,
        y: this.active.y + kick.y,
      };
      if (this.isValidPosition(candidate)) {
        this.active = candidate;
        this.lastMoveWasRotation = true;
        this.onGroundedManipulation();
        return true;
      }
    }

    return false;
  }

  hardDrop(): number {
    if (this.gameOver || !this.active) {
      return 0;
    }
    let dropped = 0;
    while (this.tryMove(0, 1)) {
      dropped++;
    }
    if (dropped > 0) {
      this.score += dropped * 2;
      this.lastMoveWasRotation = false;
    }
    this.lockPiece();
    return dropped;
  }

  holdPiece(): boolean {
    if (this.gameOver || !this.active || !this.canHold) {
      return false;
    }
    const currentType = this.active.type;
    this.canHold = false;
    if (this.hold === null) {
      this.hold = currentType;
      this.spawnNext();
    } else {
      const swapType = this.hold;
      this.hold = currentType;
      this.spawnPiece(swapType);
    }
    return true;
  }

  getGhostY(): number | null {
    if (!this.active) {
      return null;
    }
    let y = this.active.y;
    while (this.isValidPosition({ ...this.active, y: y + 1 })) {
      y++;
    }
    return y;
  }

  getActiveCells(piece: ActivePiece | null = this.active): Point[] {
    if (!piece) {
      return [];
    }
    return PIECE_SHAPES[piece.type][piece.rotation].map((p) => ({
      x: piece.x + p.x,
      y: piece.y + p.y,
    }));
  }

  getSnapshot(): GameSnapshot {
    return {
      board: this.board,
      active: this.active ? { ...this.active } : null,
      ghostY: this.getGhostY(),
      hold: this.hold,
      canHold: this.canHold,
      next: this.queue.slice(0, NEXT_QUEUE_SIZE),
      score: this.score,
      level: this.level,
      lines: this.lines,
      combo: Math.max(0, this.combo),
      backToBack: this.backToBack,
      gameOver: this.gameOver,
      lastAction: this.lastAction,
    };
  }

  /** Test/debug helper to set a cell directly on the board. */
  setCell(x: number, y: number, value: Cell): void {
    if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) {
      this.board[y][x] = value;
    }
  }

  private fillQueue(): void {
    while (this.queue.length < NEXT_QUEUE_SIZE + 7) {
      this.queue.push(this.randomizer.next());
    }
  }

  private spawnNext(): void {
    this.fillQueue();
    const nextType = this.queue.shift()!;
    this.fillQueue();
    this.spawnPiece(nextType);
  }

  private spawnPiece(type: PieceType): void {
    const piece: ActivePiece = {
      type,
      rotation: 0,
      x: 3,
      y: type === 'I' ? BUFFER_HEIGHT - 1 : BUFFER_HEIGHT,
    };

    this.gravityAccumMs = 0;
    this.lockDelayMs = 0;
    this.lockResets = 0;
    this.lastMoveWasRotation = false;

    if (!this.isValidPosition(piece)) {
      this.active = piece;
      this.gameOver = true;
      this.lastAction = 'GAME OVER';
      return;
    }

    this.active = piece;
  }

  private isValidPosition(piece: ActivePiece): boolean {
    const cells = PIECE_SHAPES[piece.type][piece.rotation];
    for (const c of cells) {
      const x = piece.x + c.x;
      const y = piece.y + c.y;
      if (x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT) {
        return false;
      }
      if (this.board[y][x] !== null) {
        return false;
      }
    }
    return true;
  }

  private tryMove(dx: number, dy: number): boolean {
    if (!this.active) {
      return false;
    }
    const candidate: ActivePiece = {
      ...this.active,
      x: this.active.x + dx,
      y: this.active.y + dy,
    };
    if (this.isValidPosition(candidate)) {
      this.active = candidate;
      return true;
    }
    return false;
  }

  private isOnGround(): boolean {
    if (!this.active) {
      return false;
    }
    return !this.isValidPosition({ ...this.active, y: this.active.y + 1 });
  }

  private onGroundedManipulation(): void {
    if (this.isOnGround() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockDelayMs = 0;
      this.lockResets++;
    }
  }

  private isTSpin(): boolean {
    if (!this.active || this.active.type !== 'T' || !this.lastMoveWasRotation) {
      return false;
    }
    const cx = this.active.x + 1;
    const cy = this.active.y + 1;
    const corners: Point[] = [
      { x: cx - 1, y: cy - 1 },
      { x: cx + 1, y: cy - 1 },
      { x: cx - 1, y: cy + 1 },
      { x: cx + 1, y: cy + 1 },
    ];
    let occupied = 0;
    for (const c of corners) {
      if (
        c.x < 0 ||
        c.x >= BOARD_WIDTH ||
        c.y < 0 ||
        c.y >= BOARD_HEIGHT ||
        this.board[c.y][c.x] !== null
      ) {
        occupied++;
      }
    }
    return occupied >= 3;
  }

  private lockPiece(): void {
    if (!this.active) {
      return;
    }

    const tSpin = this.isTSpin();
    const cells = this.getActiveCells(this.active);

    let allAboveVisible = true;
    for (const c of cells) {
      if (c.y >= BUFFER_HEIGHT) {
        allAboveVisible = false;
      }
      if (c.y >= 0 && c.y < BOARD_HEIGHT && c.x >= 0 && c.x < BOARD_WIDTH) {
        this.board[c.y][c.x] = this.active.type;
      }
    }

    const cleared = this.clearFullLines();
    this.applyScoring(cleared, tSpin);

    if (allAboveVisible && cleared === 0) {
      this.gameOver = true;
      this.active = null;
      this.lastAction = 'GAME OVER';
      return;
    }

    this.canHold = true;
    this.spawnNext();
  }

  private clearFullLines(): number {
    let cleared = 0;
    for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
      if (this.board[y].every((cell) => cell !== null)) {
        this.board.splice(y, 1);
        this.board.unshift(Array<Cell>(BOARD_WIDTH).fill(null));
        cleared++;
        y++;
      }
    }
    return cleared;
  }

  private applyScoring(cleared: number, tSpin: boolean): void {
    let basePoints = 0;
    let label = '';

    if (tSpin) {
      const tSpinTable = [400, 800, 1200, 1600];
      const tSpinNames = ['T-SPIN', 'T-SPIN SINGLE', 'T-SPIN DOUBLE', 'T-SPIN TRIPLE'];
      basePoints = tSpinTable[cleared] ?? 0;
      label = tSpinNames[cleared] ?? 'T-SPIN';
    } else if (cleared > 0) {
      const lineTable = [0, 100, 300, 500, 800];
      const lineNames = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];
      basePoints = lineTable[cleared] ?? 0;
      label = lineNames[cleared] ?? '';
    }

    if (cleared > 0) {
      const isDifficult = cleared === 4 || tSpin;
      let points = basePoints * this.level;
      if (isDifficult && this.backToBack) {
        points = Math.floor(points * 1.5);
        label = `B2B ${label}`;
      }
      this.backToBack = isDifficult;

      this.combo++;
      if (this.combo > 0) {
        points += 50 * this.combo * this.level;
      }

      this.score += points;
      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;
      this.lastAction = label;
    } else {
      this.combo = -1;
      if (tSpin) {
        this.score += basePoints * this.level;
        this.lastAction = label;
      }
    }
  }
}
