import { Board } from './board.js';
import {
  BOARD_WIDTH,
  HARD_DROP_POINTS,
  HIDDEN_HEIGHT,
  LINE_CLEAR_DELAY_MS,
  LOCK_DELAY_MS,
  MAX_FALL_STEPS_PER_UPDATE,
  MAX_LOCK_RESETS,
  MIN_SOFT_DROP_INTERVAL_MS,
  NEXT_QUEUE_SIZE,
  SOFT_DROP_FACTOR,
  SOFT_DROP_POINTS,
  SPAWN_X,
  SPAWN_Y,
} from './constants.js';
import { SevenBag } from './randomizer.js';
import { gravityIntervalMs, levelForLines, scoreLineClear, type TSpin } from './scoring.js';
import {
  cellsOf,
  kickOffsets,
  pieceId,
  type Piece,
  type Rotation,
  type TetrominoType,
} from './tetrominoes.js';

export type GameStatus = 'playing' | 'clearing' | 'paused' | 'over';

export type GameEvent =
  | { readonly type: 'lock'; readonly hardDrop: boolean }
  | {
      readonly type: 'clear';
      readonly lines: number;
      readonly tSpin: TSpin;
      readonly points: number;
      readonly combo: number;
      readonly backToBackBonus: boolean;
      readonly perfectClear: boolean;
    }
  | { readonly type: 'levelUp'; readonly level: number }
  | { readonly type: 'gameOver' };

type Listener = (event: GameEvent) => void;

/**
 * Complete Tetris game logic, free of any DOM access so it can run headless.
 * The UI drives it with `update(timeStep)` plus the action methods.
 */
export class Game {
  readonly board = new Board();
  status: GameStatus = 'playing';
  current: Piece | null = null;
  hold: TetrominoType | null = null;
  score = 0;
  lines = 0;
  level = 1;
  /** Consecutive clears; -1 means no chain is running. */
  combo = -1;
  backToBack = false;
  /** Set by the input layer while the soft drop key is held. */
  softDropping = false;
  /** A piece may only be held once between locks. */
  holdUsed = false;

  private bag: SevenBag;
  private readonly listeners: Listener[] = [];
  private fallTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lowestY = 0;
  private lastMoveWasRotation = false;
  private lastKickIndex = 0;
  private clearingRows: readonly number[] = [];
  private clearTimer = 0;

  constructor(private readonly random: () => number = Math.random) {
    this.bag = new SevenBag(random);
    this.spawnNext();
  }

  on(listener: Listener): void {
    this.listeners.push(listener);
  }

  get nextQueue(): readonly TetrominoType[] {
    return this.bag.peek(NEXT_QUEUE_SIZE);
  }

  get gravityInterval(): number {
    return gravityIntervalMs(this.level);
  }

  get softDropInterval(): number {
    return Math.max(MIN_SOFT_DROP_INTERVAL_MS, this.gravityInterval / SOFT_DROP_FACTOR);
  }

  /** Rows that are flashing before they are removed. */
  get clearingRowsInProgress(): readonly number[] {
    return this.clearingRows;
  }

  /** Progress of the line clear animation, from 0 to 1. */
  get clearProgress(): number {
    if (this.status !== 'clearing') return 0;
    return 1 - Math.max(this.clearTimer, 0) / LINE_CLEAR_DELAY_MS;
  }

  /** Advances timers by the given number of milliseconds. */
  update(dtMs: number): void {
    if (this.status === 'clearing') {
      this.clearTimer -= dtMs;
      if (this.clearTimer <= 0) this.finishLineClear();
      return;
    }
    if (this.status !== 'playing' || !this.current) return;

    const interval = this.softDropping ? this.softDropInterval : this.gravityInterval;
    this.fallTimer += dtMs;
    let steps = 0;
    while (this.fallTimer >= interval && steps < MAX_FALL_STEPS_PER_UPDATE) {
      this.fallTimer -= interval;
      if (!this.fallOneRow()) {
        this.fallTimer = 0;
        break;
      }
      steps++;
      if (this.softDropping) this.score += SOFT_DROP_POINTS;
    }
    // Rows dropped by a capped step are not replayed later.
    if (this.fallTimer >= interval) this.fallTimer = 0;

    const resting = this.current;
    if (resting && this.isGrounded()) {
      this.lockTimer += dtMs;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lockPiece(resting, false);
    } else {
      this.lockTimer = 0;
    }
  }

  moveLeft(): boolean {
    return this.move(-1);
  }

  moveRight(): boolean {
    return this.move(1);
  }

  move(direction: -1 | 1): boolean {
    const piece = this.current;
    if (!this.canAct() || !piece) return false;
    const moved: Piece = { ...piece, x: piece.x + direction };
    if (this.board.collides(cellsOf(moved))) return false;
    this.current = moved;
    this.lastMoveWasRotation = false;
    this.registerMove();
    return true;
  }

  rotateClockwise(): boolean {
    return this.rotate(1);
  }

  rotateCounterClockwise(): boolean {
    return this.rotate(-1);
  }

  /** Drops the piece straight down and locks it immediately. */
  hardDrop(): void {
    const piece = this.current;
    if (!this.canAct() || !piece) return;
    const dropped: Piece = { ...piece, y: this.ghostY() };
    this.score += (dropped.y - piece.y) * HARD_DROP_POINTS;
    this.current = dropped;
    this.resetLockDelay(dropped.y);
    this.lockPiece(dropped, true);
  }

  holdPiece(): boolean {
    const piece = this.current;
    if (!this.canAct() || !piece || this.holdUsed) return false;
    const previousHold = this.hold;
    this.hold = piece.type;
    this.holdUsed = true;
    if (previousHold) this.place(previousHold);
    else this.spawnNext();
    return true;
  }

  pause(): void {
    if (this.status === 'playing') this.status = 'paused';
  }

  togglePause(): void {
    if (this.status === 'paused') this.status = 'playing';
    else this.pause();
  }

  restart(): void {
    this.board.reset();
    this.bag = new SevenBag(this.random);
    this.status = 'playing';
    this.hold = null;
    this.holdUsed = false;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.softDropping = false;
    this.clearingRows = [];
    this.clearTimer = 0;
    this.spawnNext();
  }

  /** Row the current piece would land on if it dropped straight down. */
  ghostY(): number {
    const piece = this.current;
    if (!piece) return 0;
    let y = piece.y;
    while (!this.board.collides(cellsOf({ ...piece, y: y + 1 }))) y++;
    return y;
  }

  private canAct(): boolean {
    return this.status === 'playing' && this.current !== null;
  }

  private isGrounded(): boolean {
    const piece = this.current;
    if (!piece) return false;
    return this.board.collides(cellsOf({ ...piece, y: piece.y + 1 }));
  }

  private rotate(direction: 1 | -1): boolean {
    const piece = this.current;
    if (!this.canAct() || !piece) return false;
    const from = piece.rotation;
    const to = ((from + direction + 4) % 4) as Rotation;
    const kicks = kickOffsets(piece.type, from, to);
    for (let index = 0; index < kicks.length; index++) {
      const candidate: Piece = {
        ...piece,
        rotation: to,
        x: piece.x + kicks[index].x,
        y: piece.y + kicks[index].y,
      };
      if (this.board.collides(cellsOf(candidate))) continue;
      this.current = candidate;
      this.lastMoveWasRotation = true;
      this.lastKickIndex = index;
      this.registerMove();
      return true;
    }
    return false;
  }

  private fallOneRow(): boolean {
    const piece = this.current;
    if (!piece) return false;
    const moved: Piece = { ...piece, y: piece.y + 1 };
    if (this.board.collides(cellsOf(moved))) return false;
    this.current = moved;
    this.lastMoveWasRotation = false;
    if (moved.y > this.lowestY) this.resetLockDelay(moved.y);
    return true;
  }

  /**
   * Lock delay bookkeeping: moving or rotating a grounded piece restarts the
   * delay, but only a limited number of times per lowest row reached.
   */
  private registerMove(): void {
    const piece = this.current;
    if (!piece) return;
    if (piece.y > this.lowestY) {
      this.resetLockDelay(piece.y);
      return;
    }
    if (this.lockResets < MAX_LOCK_RESETS && this.isGrounded()) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private resetLockDelay(lowestY: number): void {
    this.lowestY = lowestY;
    this.lockTimer = 0;
    this.lockResets = 0;
  }

  private lockPiece(piece: Piece, hardDrop: boolean): void {
    const cells = cellsOf(piece);
    const tSpin = this.detectTSpin(piece);
    this.board.lock(cells, pieceId(piece.type));
    this.current = null;
    this.emit({ type: 'lock', hardDrop });

    // Lock out: the piece came to rest completely above the visible field.
    if (cells.every((cell) => cell.y < HIDDEN_HEIGHT)) {
      this.gameOver();
      return;
    }

    const fullRows = this.board.fullRows();
    const lines = fullRows.length;
    const perfectClear = lines > 0 && this.board.occupiedCount() === lines * BOARD_WIDTH;

    this.combo = lines > 0 ? this.combo + 1 : -1;
    const wasBackToBack = this.backToBack;
    const { points, backToBack } = scoreLineClear({
      lines,
      tSpin,
      level: this.level,
      combo: Math.max(this.combo, 0),
      backToBack: wasBackToBack,
      perfectClear,
    });
    this.score += points;
    this.backToBack = backToBack;
    this.lines += lines;

    if (lines > 0) {
      this.emit({
        type: 'clear',
        lines,
        tSpin,
        points,
        combo: Math.max(this.combo, 0),
        backToBackBonus: wasBackToBack && backToBack,
        perfectClear,
      });
    }

    const level = levelForLines(this.lines);
    if (level > this.level) {
      this.level = level;
      this.emit({ type: 'levelUp', level });
    }

    this.holdUsed = false;
    if (lines > 0) {
      this.status = 'clearing';
      this.clearingRows = fullRows;
      this.clearTimer = LINE_CLEAR_DELAY_MS;
    } else {
      this.spawnNext();
    }
  }

  private finishLineClear(): void {
    this.board.clearRows(this.clearingRows);
    this.clearingRows = [];
    this.status = 'playing';
    this.spawnNext();
  }

  /** 3-corner T-spin rule: the last move was a rotation and 3 corners are filled. */
  private detectTSpin(piece: Piece): TSpin {
    if (piece.type !== 'T' || !this.lastMoveWasRotation) return 'none';
    const corners = [
      this.board.isBlocked(piece.x, piece.y),
      this.board.isBlocked(piece.x + 2, piece.y),
      this.board.isBlocked(piece.x, piece.y + 2),
      this.board.isBlocked(piece.x + 2, piece.y + 2),
    ];
    if (corners.filter(Boolean).length < 3) return 'none';
    // Corners the T points at; both filled means a full T-spin.
    const frontCorners = [[0, 1], [1, 3], [2, 3], [0, 2]][piece.rotation];
    const full = frontCorners.every((index) => corners[index]);
    // The last kick of the table also upgrades a mini T-spin to a full one.
    return full || this.lastKickIndex === 4 ? 'full' : 'mini';
  }

  private spawnNext(): void {
    this.place(this.bag.next());
  }

  private place(type: TetrominoType): void {
    const piece: Piece = { type, rotation: 0, x: SPAWN_X, y: SPAWN_Y };
    if (this.board.collides(cellsOf(piece))) {
      // Block out: the spawn area is occupied.
      this.gameOver();
      return;
    }
    this.current = piece;
    this.fallTimer = 0;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    this.resetLockDelay(piece.y);
  }

  private gameOver(): void {
    this.status = 'over';
    this.current = null;
    this.emit({ type: 'gameOver' });
  }

  private emit(event: GameEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
