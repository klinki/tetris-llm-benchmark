import { BagRandomizer, type RandomSource } from './randomizer.js';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_QUEUE_SIZE,
  ROTATIONS,
  createEmptyBoard,
  forEachBlock,
  getWallKicks,
} from './tetromino.js';
import type {
  Board,
  ClearResult,
  Direction,
  GameEvent,
  GameEventListener,
  GamePhase,
  Piece,
  Point,
  Rotation,
  SpinType,
  TetrominoType,
} from './types.js';

const LINE_SCORES = [0, 100, 300, 500, 800] as const;
const T_SPIN_SCORES = [0, 800, 1200, 1600] as const;
const MINI_T_SPIN_SCORES = [0, 200, 400, 400] as const;
const PERFECT_CLEAR_SCORES = [0, 800, 1200, 1800, 2000] as const;

/**
 * The complete game rules, independent of rendering, input, and browser APIs.
 * All positions use screen coordinates: X grows right and Y grows down.
 */
export class TetrisGame {
  phase: GamePhase = 'ready';
  board: Board = createEmptyBoard();
  queue: TetrominoType[] = [];
  active: Piece | null = null;
  hold: TetrominoType | null = null;
  canHold = true;
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  softDropping = false;

  dropCounter = 0;
  lockCounter = 0;
  lockResets = 0;

  lastActionWasRotation = false;
  lastRotationKick = -1;

  private readonly randomizer: BagRandomizer;
  private readonly listeners = new Set<GameEventListener>();

  constructor(random: RandomSource = Math.random) {
    this.randomizer = new BagRandomizer(random);
    this.reset();
  }

  on(listener: GameEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  reset(): void {
    this.phase = 'ready';
    this.board = createEmptyBoard();
    this.queue = [];
    this.active = null;
    this.hold = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.softDropping = false;
    this.dropCounter = 0;
    this.lockCounter = 0;
    this.lockResets = 0;
    this.lastActionWasRotation = false;
    this.lastRotationKick = -1;
    this.refillQueue();
  }

  start(): void {
    this.reset();
    this.phase = 'playing';
    this.spawnPiece();
  }

  togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.softDropping = false;
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
    }
  }

  get gravityMs(): number {
    // Guideline gravity curve, with a small floor to keep the simulation stable.
    return Math.max(16, 1000 * Math.pow(0.8 - (this.level - 1) * 0.007, this.level - 1));
  }

  update(deltaMs: number): void {
    if (this.phase !== 'playing' || !this.active) return;
    const delta = Math.max(0, deltaMs);
    const interval = this.softDropping ? Math.min(30, this.gravityMs) : this.gravityMs;
    this.dropCounter += delta;

    let steps = 0;
    while (this.dropCounter >= interval && steps < 30 && this.active) {
      this.dropCounter -= interval;
      steps += 1;
      if (!this.moveDown()) break;
      if (this.softDropping) this.score += 1;
    }

    if (this.phase !== 'playing' || !this.active) return;
    if (!this.canMoveDown()) {
      this.lockCounter += delta;
      if (this.lockCounter >= LOCK_DELAY_MS) this.lockPiece();
    }
  }

  moveHorizontal(direction: Direction): boolean {
    if (this.phase !== 'playing' || !this.active) return false;
    const moved = { ...this.active, x: this.active.x + direction };
    if (this.collides(moved)) return false;
    this.active = moved;
    this.lastActionWasRotation = false;
    this.resetLockDelay();
    return true;
  }

  rotate(direction: Direction): boolean {
    if (this.phase !== 'playing' || !this.active) return false;
    const piece = this.active;
    const target = ((piece.rotation + direction + 4) % 4) as Rotation;
    const kicks = getWallKicks(piece.type, piece.rotation, target);

    // The O piece has no distinct rotated matrix and therefore no kick table.
    if (kicks.length === 0) {
      const candidate: Piece = { ...piece, rotation: target };
      if (this.collides(candidate)) return false;
      this.active = candidate;
      this.lastActionWasRotation = true;
      this.lastRotationKick = 0;
      this.resetLockDelay();
      return true;
    }

    for (let index = 0; index < kicks.length; index += 1) {
      const kick = kicks[index]!;
      const candidate: Piece = {
        ...piece,
        rotation: target,
        x: piece.x + kick.x,
        y: piece.y + kick.y,
      };
      if (this.collides(candidate)) continue;
      this.active = candidate;
      this.lastActionWasRotation = true;
      this.lastRotationKick = index;
      this.resetLockDelay();
      return true;
    }
    return false;
  }

  setSoftDropping(enabled: boolean): void {
    this.softDropping = enabled && this.phase === 'playing';
    if (this.softDropping) this.dropCounter = Math.max(this.dropCounter, 30);
  }

  hardDrop(): number {
    if (this.phase !== 'playing' || !this.active) return 0;
    const distance = this.ghostY() - this.active.y;
    this.active = { ...this.active, y: this.ghostY() };
    this.score += distance * 2;
    this.lockPiece();
    return distance;
  }

  holdPiece(): boolean {
    if (this.phase !== 'playing' || !this.active || !this.canHold) return false;
    const outgoing = this.active.type;
    const incoming = this.hold;
    this.hold = outgoing;
    this.canHold = false;
    this.spawnPiece(incoming ?? undefined);
    this.emit({ type: 'hold' });
    return true;
  }

  ghostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (!this.collides({ ...this.active, y: y + 1 })) y += 1;
    return y;
  }

  collides(piece: Piece): boolean {
    const matrix = ROTATIONS[piece.type][piece.rotation];
    for (let y = 0; y < matrix.length; y += 1) {
      for (let x = 0; x < matrix.length; x += 1) {
        if (!matrix[y]?.[x]) continue;
        const boardX = piece.x + x;
        const boardY = piece.y + y;
        if (boardX < 0 || boardX >= BOARD_WIDTH || boardY >= BOARD_HEIGHT) return true;
        if (boardY >= 0 && this.board[boardY]?.[boardX]) return true;
      }
    }
    return false;
  }

  private canMoveDown(): boolean {
    return this.active !== null && !this.collides({ ...this.active, y: this.active.y + 1 });
  }

  private moveDown(): boolean {
    if (!this.active || !this.canMoveDown()) return false;
    this.active = { ...this.active, y: this.active.y + 1 };
    this.lastActionWasRotation = false;
    this.dropCounter = 0;
    this.lockCounter = 0;
    this.lockResets = 0;
    return true;
  }

  private resetLockDelay(): void {
    if (!this.active || this.canMoveDown() || this.lockResets >= MAX_LOCK_RESETS) return;
    this.lockCounter = 0;
    this.lockResets += 1;
  }

  private refillQueue(): void {
    while (this.queue.length < NEXT_QUEUE_SIZE) this.queue.push(this.randomizer.next());
  }

  private spawnPiece(type?: TetrominoType): void {
    const nextType = type ?? this.queue.shift()!;
    if (type === undefined) this.refillQueue();
    const spawnX = nextType === 'O' ? 4 : 3;
    const piece: Piece = { type: nextType, rotation: 0, x: spawnX, y: 0 };
    this.active = piece;
    this.dropCounter = 0;
    this.lockCounter = 0;
    this.lockResets = 0;
    this.softDropping = false;
    this.lastActionWasRotation = false;
    this.lastRotationKick = -1;

    if (this.collides(piece)) {
      this.phase = 'gameover';
      this.emit({ type: 'gameover' });
    }
  }

  private lockPiece(): void {
    if (!this.active) return;
    const piece = this.active;
    const spin = this.detectTSpin(piece);
    let toppedOut = false;

    forEachBlock(piece.type, piece.rotation, (x, y) => {
      const boardX = piece.x + x;
      const boardY = piece.y + y;
      if (boardY < 0) {
        toppedOut = true;
      } else {
        this.board[boardY]![boardX] = piece.type;
      }
    });

    this.active = null;
    this.softDropping = false;
    this.lastActionWasRotation = false;
    this.lastRotationKick = -1;
    this.canHold = true;

    if (toppedOut) {
      this.phase = 'gameover';
      this.emit({ type: 'gameover' });
      return;
    }

    const result = this.clearLines(spin);
    this.emit({ type: 'lock', result });
    if (result.lines > 0) this.emit({ type: 'clear', result });
    if (result.levelUp) this.emit({ type: 'levelup' });
    this.spawnPiece();
  }

  private clearLines(spin: SpinType): ClearResult {
    const rows: number[] = [];
    for (let y = 0; y < this.board.length; y += 1) {
      if (this.board[y]!.every((cell) => cell !== null)) rows.push(y);
    }

    const lineCount = rows.length;
    const difficult = lineCount === 4 || (lineCount > 0 && spin !== 'none');
    const chained = difficult && this.backToBack;
    let points = 0;
    let levelUp = false;

    if (lineCount > 0) {
      const remaining = this.board.filter((_, y) => !rows.includes(y));
      while (remaining.length < BOARD_HEIGHT) remaining.unshift(Array<TetrominoType | null>(BOARD_WIDTH).fill(null));
      this.board = remaining;

      this.combo += 1;
      this.backToBack = difficult;
      let base: number = LINE_SCORES[lineCount] ?? 0;
      if (spin === 'full') base = T_SPIN_SCORES[lineCount] ?? 0;
      if (spin === 'mini') base = MINI_T_SPIN_SCORES[lineCount] ?? 0;
      points += Math.round(base * this.level * (chained ? 1.5 : 1));
      if (this.combo > 0) points += 50 * this.combo * this.level;

      const perfectClear = this.board.every((row) => row.every((cell) => cell === null));
      if (perfectClear) {
        const perfectBase = lineCount === 4 && chained ? 3200 : (PERFECT_CLEAR_SCORES[lineCount] ?? 0);
        points += perfectBase * this.level;
      }

      this.lines += lineCount;
      const nextLevel = Math.floor(this.lines / 10) + 1;
      levelUp = nextLevel > this.level;
      this.level = nextLevel;
    } else {
      this.combo = -1;
      if (spin === 'full') points += 400 * this.level;
      if (spin === 'mini') points += 100 * this.level;
    }

    this.score += points;
    return {
      rows,
      lines: lineCount,
      points,
      spin,
      backToBack: chained,
      combo: this.combo,
      perfectClear: lineCount > 0 && this.board.every((row) => row.every((cell) => cell === null)),
      levelUp,
    };
  }

  private detectTSpin(piece: Piece): SpinType {
    if (piece.type !== 'T' || !this.lastActionWasRotation) return 'none';
    const center = { x: piece.x + 1, y: piece.y + 1 };
    const cornersByRotation: Record<Rotation, { front: Point[]; back: Point[] }> = {
      0: { front: [{ x: -1, y: -1 }, { x: 1, y: -1 }], back: [{ x: -1, y: 1 }, { x: 1, y: 1 }] },
      1: { front: [{ x: 1, y: -1 }, { x: 1, y: 1 }], back: [{ x: -1, y: -1 }, { x: -1, y: 1 }] },
      2: { front: [{ x: -1, y: 1 }, { x: 1, y: 1 }], back: [{ x: -1, y: -1 }, { x: 1, y: -1 }] },
      3: { front: [{ x: -1, y: -1 }, { x: -1, y: 1 }], back: [{ x: 1, y: -1 }, { x: 1, y: 1 }] },
    };
    const occupied = (point: Point): boolean => {
      const x = center.x + point.x;
      const y = center.y + point.y;
      return x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT || Boolean(this.board[y]?.[x]);
    };
    const corners = cornersByRotation[piece.rotation];
    const occupiedCount = [...corners.front, ...corners.back].filter(occupied).length;
    if (occupiedCount < 3) return 'none';
    if (corners.front.every(occupied) || this.lastRotationKick === 4) return 'full';
    return 'mini';
  }

  private emit(event: GameEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
