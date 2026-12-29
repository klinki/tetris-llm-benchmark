import { Board } from './board.js';
import {
  createPiece,
  getKicks,
  nextRotation,
} from './pieces.js';
import { BagRandomizer } from './randomizer.js';
import type {
  ActivePiece,
  ClearResult,
  GameEvent,
  GameStatus,
  PieceType,
  TSpinType,
} from './types.js';

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const NEXT_QUEUE_SIZE = 5;

/** Guideline gravity, expressed as milliseconds per row. */
const GRAVITY_TABLE = [
  1000, 793, 618, 473, 351, 255, 183, 130, 92, 64, 43, 28, 18, 11, 7,
] as const;

export function gravityMs(level: number): number {
  return GRAVITY_TABLE[Math.min(Math.max(level, 1), GRAVITY_TABLE.length) - 1];
}

export interface TetrisGameOptions {
  random?: () => number;
  onEvent?: (event: GameEvent) => void;
}

type LastAction = 'spawn' | 'move' | 'rotate' | 'fall' | 'hardDrop';

export class TetrisGame {
  readonly board = new Board();
  active: ActivePiece | null = null;
  queue: PieceType[] = [];
  hold: PieceType | null = null;
  canHold = true;
  status: GameStatus = 'ready';
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;

  gravityAccumulator = 0;
  lockTimer = 0;
  lockResets = 0;

  private bag: BagRandomizer;
  private readonly random: () => number;
  private readonly onEvent?: (event: GameEvent) => void;
  private lastAction: LastAction = 'spawn';

  constructor(options: TetrisGameOptions = {}) {
    this.random = options.random ?? Math.random;
    this.bag = new BagRandomizer(this.random);
    this.onEvent = options.onEvent;
  }

  start(): void {
    this.board.reset();
    this.bag.reset();
    this.active = null;
    this.queue = [];
    this.hold = null;
    this.canHold = true;
    this.status = 'playing';
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastAction = 'spawn';
    this.fillQueue();
    this.emit({ type: 'start' });
    this.spawnNext();
  }

  restart(): void {
    this.start();
  }

  pause(): void {
    if (this.status !== 'playing') return;
    this.status = 'paused';
    this.emit({ type: 'pause' });
  }

  resume(): void {
    if (this.status !== 'paused') return;
    this.status = 'playing';
    this.emit({ type: 'resume' });
  }

  togglePause(): void {
    if (this.status === 'playing') this.pause();
    else if (this.status === 'paused') this.resume();
  }

  update(deltaMs: number, softDrop = false): void {
    if (this.status !== 'playing') return;
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;
    if (!this.active) this.spawnNext();
    if (!this.active || this.status !== 'playing') return;

    const wasGrounded = this.isGrounded();
    const interval = softDrop ? Math.min(40, gravityMs(this.level)) : gravityMs(this.level);
    this.gravityAccumulator += deltaMs;
    let moved = false;

    while (this.gravityAccumulator >= interval && this.status === 'playing') {
      this.gravityAccumulator -= interval;
      if (!this.active || !this.canMove(0, 1)) {
        this.gravityAccumulator = 0;
        break;
      }
      this.active.y += 1;
      this.lastAction = 'fall';
      moved = true;
      if (softDrop) this.score += 1;
    }

    if (!this.active) return;

    if (this.isGrounded()) {
      if (!wasGrounded) this.lockTimer = 0;
      if (wasGrounded && !moved) this.lockTimer += deltaMs;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lockPiece();
    } else {
      this.lockTimer = 0;
    }

    if (moved && this.status === 'playing') this.emit({ type: 'update' });
  }

  move(direction: -1 | 1): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    if (!this.canMove(direction, 0)) return false;

    this.active.x += direction;
    this.lastAction = 'move';
    this.resetLockDelay();
    this.emit({ type: 'move' });
    this.emit({ type: 'update' });
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (this.status !== 'playing' || !this.active) return false;

    const piece = this.active;
    const target = nextRotation(piece.rotation, direction);
    const kicks = getKicks(piece.type, piece.rotation, target);
    let kicked = false;

    for (const [offsetX, offsetY] of kicks) {
      const candidate: ActivePiece = {
        type: piece.type,
        rotation: target,
        x: piece.x + offsetX,
        y: piece.y + offsetY,
      };
      if (this.board.collides(candidate)) continue;

      this.active = candidate;
      this.lastAction = 'rotate';
      kicked = offsetX !== 0 || offsetY !== 0;
      this.resetLockDelay();
      this.emit({ type: 'rotate', kicked });
      this.emit({ type: 'update' });
      return true;
    }
    return false;
  }

  softDropStep(): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    if (!this.canMove(0, 1)) return false;

    this.active.y += 1;
    this.active = { ...this.active };
    this.score += 1;
    this.lastAction = 'fall';
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.emit({ type: 'update' });
    return true;
  }

  hardDrop(): boolean {
    if (this.status !== 'playing' || !this.active) return false;

    let distance = 0;
    while (this.canMove(0, 1)) {
      if (this.active) this.active.y += 1;
      distance += 1;
    }
    this.score += distance * 2;
    this.lastAction = 'hardDrop';
    this.emit({ type: 'drop', cells: distance });
    this.lockPiece();
    return true;
  }

  holdPiece(): boolean {
    if (this.status !== 'playing' || !this.active || !this.canHold) return false;

    const currentType = this.active.type;
    if (this.hold === null) {
      this.hold = currentType;
      this.spawnNext();
    } else {
      const swappedType = this.hold;
      this.hold = currentType;
      this.active = createPiece(swappedType);
      this.lastAction = 'spawn';
      this.gravityAccumulator = 0;
      this.lockTimer = 0;
      this.lockResets = 0;
      if (this.board.collides(this.active)) {
        this.endGame();
        return false;
      }
      this.emit({ type: 'update' });
    }

    this.canHold = false;
    this.emit({ type: 'hold' });
    return true;
  }

  getGhostPiece(): ActivePiece | null {
    if (!this.active) return null;
    const ghost = { ...this.active };
    while (!this.board.collides({ ...ghost, y: ghost.y + 1 })) ghost.y += 1;
    return ghost;
  }

  isGrounded(): boolean {
    return this.active !== null && this.board.collides({ ...this.active, y: this.active.y + 1 });
  }

  /** Locks the current piece. Public so the rules can be exercised headlessly. */
  lockPiece(): void {
    if (this.status !== 'playing' || !this.active) return;

    const piece = this.active;
    const tspin = this.detectTSpin(piece);
    const lockedAboveField = this.board.merge(piece);
    this.active = null;
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;

    if (lockedAboveField) {
      this.endGame();
      return;
    }

    const fullRows = this.board.getFullRows().length;
    const cleared = this.board.clearLines(fullRows);
    const previousLevel = this.level;
    let result: ClearResult | null = null;

    if (cleared > 0) {
      result = this.applyScore(cleared, tspin);
      this.emit({ type: 'clear', result });
    } else {
      this.combo = -1;
      if (tspin !== 'none') {
        this.score += (tspin === 'full' ? 400 : 100) * this.level;
        this.emit({ type: 'update' });
      }
    }

    this.emit({ type: 'lock', piece: piece.type, result });
    if (this.level > previousLevel) this.emit({ type: 'levelup', level: this.level });
    this.spawnNext();
  }

  private canMove(dx: number, dy: number): boolean {
    if (!this.active) return false;
    return !this.board.collides({ ...this.active, x: this.active.x + dx, y: this.active.y + dy });
  }

  private resetLockDelay(): void {
    if (!this.active) return;
    if (!this.isGrounded()) {
      this.lockTimer = 0;
      return;
    }
    if (this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets += 1;
    }
  }

  private fillQueue(): void {
    while (this.queue.length < NEXT_QUEUE_SIZE) this.queue.push(this.bag.next());
  }

  private spawnNext(): void {
    const type = this.queue.shift();
    if (!type) return;
    this.fillQueue();
    this.active = createPiece(type);
    this.canHold = true;
    this.lastAction = 'spawn';
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;

    if (this.board.collides(this.active)) {
      this.endGame();
      return;
    }
    this.emit({ type: 'update' });
  }

  private detectTSpin(piece: ActivePiece): TSpinType {
    if (piece.type !== 'T' || this.lastAction !== 'rotate') return 'none';

    const centerX = piece.x + 1;
    const centerY = piece.y + 1;
    const corners = [
      this.board.isOccupied(centerX - 1, centerY - 1),
      this.board.isOccupied(centerX + 1, centerY - 1),
      this.board.isOccupied(centerX - 1, centerY + 1),
      this.board.isOccupied(centerX + 1, centerY + 1),
    ];
    if (corners.filter(Boolean).length < 3) return 'none';

    const frontCorners: readonly [boolean, boolean][] = [
      [corners[0], corners[1]],
      [corners[1], corners[3]],
      [corners[2], corners[3]],
      [corners[0], corners[2]],
    ];
    const [frontLeft, frontRight] = frontCorners[piece.rotation];
    return frontLeft && frontRight ? 'full' : 'mini';
  }

  private applyScore(cleared: number, tspin: TSpinType): ClearResult {
    const scoringLevel = this.level;
    const difficult = cleared === 4 || tspin !== 'none';
    const continuedBackToBack = difficult && this.backToBack;
    this.backToBack = difficult;
    this.combo += 1;

    let base: number;
    if (tspin === 'mini') base = [0, 100, 200, 400, 400][cleared];
    else if (tspin === 'full') base = [400, 800, 1200, 1600, 1600][cleared];
    else base = [0, 100, 300, 500, 800][cleared];

    let points = Math.floor(base * (continuedBackToBack ? 1.5 : 1) * scoringLevel);
    if (this.combo > 0) points += 50 * this.combo * scoringLevel;

    const perfectClear = this.board.isEmpty();
    if (perfectClear) points += [0, 800, 1200, 1800, 2000][cleared] * scoringLevel;

    this.score += points;
    this.lines += cleared;
    this.level = Math.floor(this.lines / 10) + 1;

    return {
      lines: cleared,
      points,
      tspin,
      perfectClear,
      backToBack: continuedBackToBack,
      combo: this.combo,
      level: scoringLevel,
    };
  }

  private endGame(): void {
    this.status = 'gameover';
    this.active = null;
    this.emit({ type: 'gameover', score: this.score });
  }

  private emit(event: GameEvent): void {
    this.onEvent?.(event);
  }
}
