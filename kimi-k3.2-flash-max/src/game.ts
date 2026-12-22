import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_QUEUE_SIZE,
  SOFT_DROP_INTERVAL_MS,
} from './constants.js';
import { collides, createPiece, getCells, getWallKicks } from './pieces.js';
import { BagRandomizer, createSeededRandom } from './randomizer.js';
import { calculateLineScore, getLineClearLabel, gravityIntervalMs } from './scoring.js';
import type {
  CellValue,
  GameEvent,
  GameOptions,
  LockResult,
  Piece,
  Rotation,
  TSpinKind,
  TetrominoType,
} from './types.js';

type Listener = (detail?: unknown) => void;

function createEmptyBoard(): CellValue[][] {
  return Array.from({ length: BOARD_HEIGHT }, () =>
    Array<CellValue>(BOARD_WIDTH).fill(null),
  );
}

function createEmptyRow(): CellValue[] {
  return Array<CellValue>(BOARD_WIDTH).fill(null);
}

/**
 * Pure, headless-friendly Tetris engine following the Tetris Guideline.
 * Coordinates use y = 0 for the top visible row; blocks above the skyline have y < 0.
 */
export class TetrisGame {
  readonly width = BOARD_WIDTH;
  readonly height = BOARD_HEIGHT;

  board: CellValue[][] = createEmptyBoard();
  activePiece: Piece | null = null;
  nextQueue: TetrominoType[] = [];
  holdPiece: TetrominoType | null = null;
  canHold = true;

  score = 0;
  lines = 0;
  level: number;
  /** Zero-indexed combo counter: -1 when inactive, 0 on the first clear, 1 on the second, etc. */
  combo = -1;
  backToBack = false;

  gameOver = false;
  paused = false;

  lockTimer = 0;
  lockResets = 0;
  gravityAccumulator = 0;
  softDropActive = false;

  lastAction: 'spawn' | 'move' | 'rotate' | 'drop' = 'spawn';
  lastRotationKick = 0;
  lastHardDropDistance = 0;
  lastLockResult: LockResult | null = null;

  readonly lockDelayMs: number;
  readonly maxLockResets: number;
  readonly nextQueueSize: number;
  readonly startLevel: number;

  private readonly seed?: number;
  private readonly customRandom?: () => number;
  private readonly gravityOverride?: (level: number) => number;
  private randomizer: BagRandomizer;
  private pieceDropPoints = 0;
  private readonly listeners = new Map<GameEvent, Set<Listener>>();

  constructor(options: GameOptions = {}) {
    this.seed = options.seed;
    this.customRandom = options.random;
    this.startLevel = Math.max(1, Math.floor(options.startLevel ?? 1));
    this.level = this.startLevel;
    this.lockDelayMs = options.lockDelayMs ?? LOCK_DELAY_MS;
    this.maxLockResets = options.maxLockResets ?? MAX_LOCK_RESETS;
    this.nextQueueSize = options.nextQueueSize ?? NEXT_QUEUE_SIZE;
    this.gravityOverride = options.gravityIntervalMs;
    this.randomizer = this.createRandomizer();
    this.restart();
  }

  private createRandomizer(): BagRandomizer {
    if (this.seed !== undefined) return new BagRandomizer(createSeededRandom(this.seed));
    if (this.customRandom) return new BagRandomizer(this.customRandom);
    return new BagRandomizer();
  }

  /** Alias commonly used by callers and tests. */
  get currentPiece(): Piece | null {
    return this.activePiece;
  }

  set currentPiece(piece: Piece | null) {
    this.activePiece = piece ? { ...piece } : null;
  }

  get active(): Piece | null {
    return this.activePiece;
  }

  get heldPiece(): TetrominoType | null {
    return this.holdPiece;
  }

  get ghostY(): number {
    return this.getGhostY();
  }

  get grounded(): boolean {
    return this.isGrounded();
  }

  get lockDelayRemaining(): number {
    return Math.max(0, this.lockDelayMs - this.lockTimer);
  }

  /** Number of consecutive line-clearing locks (0 when the last lock cleared nothing). */
  get comboCount(): number {
    return this.combo >= 0 ? this.combo + 1 : 0;
  }

  get bag(): TetrominoType[] {
    return this.randomizer.remaining();
  }

  on(event: GameEvent, listener: Listener): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener);
    return () => this.off(event, listener);
  }

  off(event: GameEvent, listener: Listener): void {
    this.listeners.get(event)?.delete(listener);
  }

  private emit(event: GameEvent, detail?: unknown): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of [...set]) listener(detail);
  }

  private canAct(): boolean {
    return !this.gameOver && !this.paused && this.activePiece !== null;
  }

  private ensureQueue(): void {
    while (this.nextQueue.length < this.nextQueueSize) {
      this.nextQueue.push(this.randomizer.next());
    }
  }

  isValidPosition(piece: Piece): boolean {
    return !collides(this.board, piece);
  }

  canPlace(piece: Piece): boolean {
    return this.isValidPosition(piece);
  }

  isGrounded(piece: Piece | null = this.activePiece): boolean {
    if (!piece) return false;
    return collides(this.board, { ...piece, y: piece.y + 1 });
  }

  getGhostY(piece: Piece | null = this.activePiece): number {
    if (!piece) return 0;
    let y = piece.y;
    while (!collides(this.board, { ...piece, y: y + 1 })) y += 1;
    return y;
  }

  getGhostPiece(): Piece | null {
    if (!this.activePiece) return null;
    return { ...this.activePiece, y: this.getGhostY() };
  }

  getCell(x: number, y: number): CellValue {
    if (y < 0 || y >= this.height || x < 0 || x >= this.width) return null;
    return this.board[y][x];
  }

  isBoardEmpty(): boolean {
    return this.board.every((row) => row.every((cell) => cell === null));
  }

  /** Readable ASCII board (rows separated by newlines, '.' for empty cells). */
  serializeBoard(): string {
    return this.board.map((row) => row.map((cell) => cell ?? '.').join('')).join('\n');
  }

  move(dx: number, dy: number): boolean {
    if (!this.canAct() || !this.activePiece || (dx === 0 && dy === 0)) return false;
    const wasGrounded = this.isGrounded();
    const candidate: Piece = {
      ...this.activePiece,
      x: this.activePiece.x + dx,
      y: this.activePiece.y + dy,
    };
    if (collides(this.board, candidate)) return false;

    this.activePiece = candidate;
    this.lastAction = 'move';

    if (dy !== 0) {
      // Vertical motion never uses up horizontal movement resets.
      this.lockTimer = 0;
    } else if (wasGrounded || this.isGrounded()) {
      this.resetLockTimerIfAllowed();
    }

    this.emit('move', { dx, dy, piece: this.activePiece });
    return true;
  }

  moveLeft(): boolean {
    return this.move(-1, 0);
  }

  moveRight(): boolean {
    return this.move(1, 0);
  }

  /** Move one cell down under player control and award the Guideline soft-drop point. */
  moveDown(): boolean {
    if (!this.canAct()) return false;
    if (this.move(0, 1)) {
      this.score += 1;
      this.pieceDropPoints += 1;
      this.gravityAccumulator = 0;
      this.lastAction = 'drop';
      this.emit('softdrop', { points: 1 });
      return true;
    }
    return false;
  }

  setSoftDrop(active: boolean): void {
    if (this.softDropActive === active) return;
    this.softDropActive = active;
    this.gravityAccumulator = 0;
  }

  /** Instantly drop to the ghost piece and lock; returns the number of rows dropped. */
  hardDrop(): number {
    if (!this.canAct() || !this.activePiece) return 0;
    const targetY = this.getGhostY();
    const distance = targetY - this.activePiece.y;
    this.activePiece = { ...this.activePiece, y: targetY };
    this.lastHardDropDistance = distance;
    const dropPoints = distance * 2;
    this.score += dropPoints;
    this.pieceDropPoints += dropPoints;
    this.gravityAccumulator = 0;
    this.emit('harddrop', { distance, points: dropPoints });
    // Deliberately keep lastAction untouched: Guideline T-spins may be hard-dropped.
    this.lockPiece();
    return distance;
  }

  rotate(direction: 1 | -1 | 'cw' | 'ccw' = 1): boolean {
    if (!this.canAct() || !this.activePiece) return false;
    const dir = direction === -1 || direction === 'ccw' ? -1 : 1;
    const from = this.activePiece.rotation;
    const to = (((from + dir) % 4) + 4) % 4 as Rotation;
    const kicks = getWallKicks(this.activePiece.type, from, to);
    const wasGrounded = this.isGrounded();

    for (let i = 0; i < kicks.length; i += 1) {
      const [kx, ky] = kicks[i];
      const candidate: Piece = {
        ...this.activePiece,
        rotation: to,
        x: this.activePiece.x + kx,
        y: this.activePiece.y + ky,
      };
      if (!collides(this.board, candidate)) {
        this.activePiece = candidate;
        this.lastAction = 'rotate';
        this.lastRotationKick = i;
        if (wasGrounded || this.isGrounded()) this.resetLockTimerIfAllowed();
        this.emit('rotate', { from, to, kickIndex: i, piece: this.activePiece });
        return true;
      }
    }
    return false;
  }

  rotateClockwise(): boolean {
    return this.rotate(1);
  }

  rotateCounterClockwise(): boolean {
    return this.rotate(-1);
  }

  rotateCW(): boolean {
    return this.rotate(1);
  }

  rotateCCW(): boolean {
    return this.rotate(-1);
  }

  hold(): boolean {
    if (!this.canAct() || !this.canHold || !this.activePiece) return false;
    const current = this.activePiece.type;
    this.canHold = false;

    if (this.holdPiece === null) {
      this.holdPiece = current;
      this.spawnNext();
    } else {
      const swapped = this.holdPiece;
      this.holdPiece = current;
      this.spawnPiece(swapped);
    }

    this.emit('hold', { holdPiece: this.holdPiece });
    return true;
  }

  spawnNext(): boolean {
    this.ensureQueue();
    const type = this.nextQueue.shift()!;
    this.ensureQueue();
    return this.spawnPiece(type);
  }

  spawnPiece(type: TetrominoType): boolean {
    const piece = createPiece(type);
    this.lockTimer = 0;
    this.lockResets = 0;
    this.gravityAccumulator = 0;
    this.pieceDropPoints = 0;
    this.lastAction = 'spawn';
    this.lastRotationKick = 0;
    this.lastHardDropDistance = 0;
    this.activePiece = piece;

    if (collides(this.board, piece)) {
      this.triggerGameOver();
      return false;
    }

    this.emit('spawn', piece);
    return true;
  }

  private resetLockTimerIfAllowed(): void {
    if (this.lockResets < this.maxLockResets) {
      this.lockTimer = 0;
      this.lockResets += 1;
    }
  }

  /**
   * Advance gravity and lock delay by deltaMs milliseconds.
   * Call once per animation frame with the elapsed time.
   */
  update(deltaMs: number): void {
    if (!this.canAct() || !Number.isFinite(deltaMs) || deltaMs <= 0 || !this.activePiece) return;

    const gravityMs = this.gravityOverride
      ? this.gravityOverride(this.level)
      : gravityIntervalMs(this.level);

    if (this.softDropActive) {
      const interval = Math.max(1, Math.min(SOFT_DROP_INTERVAL_MS, gravityMs));
      this.gravityAccumulator += deltaMs;
      let steps = 0;
      while (this.gravityAccumulator >= interval && steps < BOARD_HEIGHT * 2) {
        this.gravityAccumulator -= interval;
        steps += 1;
        if (!this.move(0, 1)) {
          this.gravityAccumulator = 0;
          break;
        }
        this.score += 1;
        this.pieceDropPoints += 1;
        this.lastAction = 'drop';
      }
    } else {
      this.gravityAccumulator += deltaMs;
      const interval = Math.max(1, gravityMs);
      if (this.gravityAccumulator >= interval) {
        const steps = Math.min(BOARD_HEIGHT * 2, Math.floor(this.gravityAccumulator / interval));
        this.gravityAccumulator %= interval;
        for (let i = 0; i < steps; i += 1) {
          if (!this.move(0, 1)) {
            this.gravityAccumulator = 0;
            break;
          }
          this.lastAction = 'drop';
        }
      }
    }

    if (this.gameOver || !this.activePiece) return;

    if (this.isGrounded()) {
      this.lockTimer += deltaMs;
      if (this.lockTimer >= this.lockDelayMs) this.lockPiece();
    } else {
      this.lockTimer = 0;
    }
  }

  /** Alias for update(), convenient in deterministic tests. */
  tick(deltaMs: number): void {
    this.update(deltaMs);
  }

  detectTSpin(
    piece: Piece | null = this.activePiece,
    lastMoveWasRotation: boolean = this.lastAction === 'rotate',
    kickIndex: number = this.lastRotationKick,
  ): TSpinKind {
    if (!piece || piece.type !== 'T' || !lastMoveWasRotation) return 'none';

    const occupied = (x: number, y: number): boolean => {
      if (x < 0 || x >= this.width || y < 0 || y >= this.height) return true;
      return this.board[y][x] !== null;
    };

    const corners: ReadonlyArray<readonly [number, number]> = [
      [piece.x, piece.y],
      [piece.x + 2, piece.y],
      [piece.x, piece.y + 2],
      [piece.x + 2, piece.y + 2],
    ];
    const occupiedCorners = corners.map(([x, y]) => occupied(x, y));
    if (occupiedCorners.filter(Boolean).length < 3) return 'none';

    // Front corners point in the direction the T's nub faces for each SRS rotation state.
    const frontPairs: Record<Rotation, [number, number]> = {
      0: [0, 1],
      1: [1, 3],
      2: [2, 3],
      3: [0, 2],
    };
    const [a, b] = frontPairs[piece.rotation];
    // The fifth kick (the +/-1, 2 offset) upgrades a mini to a full T-spin.
    const isFull = (occupiedCorners[a] && occupiedCorners[b]) || kickIndex === 4;
    return isFull ? 'full' : 'mini';
  }

  lockPiece(): LockResult | null {
    if (this.gameOver || !this.activePiece) return null;

    const piece = this.activePiece;
    const cells = getCells(piece);
    const tSpin = this.detectTSpin(piece, this.lastAction === 'rotate', this.lastRotationKick);
    const lockOut = cells.every((cell) => cell.y < 0);

    if (lockOut) {
      const result: LockResult = {
        linesCleared: 0,
        clearedRows: [],
        tSpin: 'none',
        perfectClear: false,
        backToBackApplied: false,
        backToBackChain: this.backToBack,
        combo: -1,
        linePoints: 0,
        comboBonus: 0,
        perfectClearBonus: 0,
        dropPoints: this.pieceDropPoints,
        totalPoints: this.pieceDropPoints,
        label: 'TOP OUT',
        lockOut: true,
      };
      this.lastLockResult = result;
      this.emit('lock', result);
      this.triggerGameOver();
      return result;
    }

    for (const { x, y } of cells) {
      if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
        this.board[y][x] = piece.type;
      }
    }

    const clearedRows: number[] = [];
    for (let y = 0; y < this.height; y += 1) {
      if (this.board[y].every((cell) => cell !== null)) clearedRows.push(y);
    }

    for (let i = clearedRows.length - 1; i >= 0; i -= 1) {
      this.board.splice(clearedRows[i], 1);
    }
    for (let i = 0; i < clearedRows.length; i += 1) {
      this.board.unshift(createEmptyRow());
    }

    const linesCleared = clearedRows.length;
    const perfectClear =
      linesCleared > 0 && this.board.every((row) => row.every((cell) => cell === null));

    this.combo = linesCleared > 0 ? this.combo + 1 : -1;

    const breakdown = calculateLineScore({
      lines: linesCleared,
      level: this.level,
      tSpin,
      backToBack: this.backToBack,
      combo: this.combo,
      perfectClear,
    });

    if (linesCleared > 0) {
      this.backToBack = breakdown.difficult;
    }

    this.score += breakdown.points;
    this.lines += linesCleared;
    this.level = this.startLevel + Math.floor(this.lines / 10);
    this.canHold = true;
    this.softDropActive = false;

    const result: LockResult = {
      linesCleared,
      clearedRows,
      tSpin,
      perfectClear,
      backToBackApplied: breakdown.backToBackApplied,
      backToBackChain: this.backToBack,
      combo: this.combo,
      linePoints: breakdown.basePoints,
      comboBonus: breakdown.comboBonus,
      perfectClearBonus: breakdown.perfectClearBonus,
      dropPoints: this.pieceDropPoints,
      totalPoints: breakdown.points + this.pieceDropPoints,
      label: getLineClearLabel(
        linesCleared,
        tSpin,
        breakdown.backToBackApplied,
        this.combo,
        perfectClear,
      ),
      lockOut: false,
    };

    this.lastLockResult = result;
    this.emit('lock', result);
    if (linesCleared > 0) this.emit('lineclear', result);

    this.spawnNext();
    return result;
  }

  private triggerGameOver(): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.paused = false;
    this.softDropActive = false;
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.emit('gameover', { score: this.score, lines: this.lines, level: this.level });
  }

  pause(): void {
    if (this.gameOver || this.paused) return;
    this.paused = true;
    this.softDropActive = false;
    this.emit('pause');
  }

  resume(): void {
    if (this.gameOver || !this.paused) return;
    this.paused = false;
    this.gravityAccumulator = 0;
    this.emit('resume');
  }

  togglePause(): void {
    if (this.paused) this.resume();
    else this.pause();
  }

  restart(): void {
    this.board.length = 0;
    this.board.push(...createEmptyBoard());
    this.nextQueue.length = 0;
    this.holdPiece = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = this.startLevel;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.paused = false;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.gravityAccumulator = 0;
    this.softDropActive = false;
    this.lastAction = 'spawn';
    this.lastRotationKick = 0;
    this.lastHardDropDistance = 0;
    this.lastLockResult = null;
    this.pieceDropPoints = 0;
    this.randomizer = this.createRandomizer();
    this.ensureQueue();
    this.spawnNext();
    this.emit('restart');
  }

  reset(): void {
    this.restart();
  }
}

export { TetrisGame as Game };
export default TetrisGame;
