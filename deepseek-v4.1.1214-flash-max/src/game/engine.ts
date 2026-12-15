import { SevenBag } from './bag.js';
import {
  getClearBase,
  getComboBonus,
  getPerfectClearBonus,
  gravityIntervalMs,
  levelForLines,
  type TSpinKind,
} from './scoring.js';
import {
  getWallKicks,
  SHAPES,
  SPAWN_POSITIONS,
  type PieceState,
  type PieceType,
  type Rotation,
} from './tetromino.js';

export const BOARD_COLS = 10;
export const BOARD_ROWS = 20;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const NEXT_QUEUE_SIZE = 5;
export const SOFT_DROP_FACTOR = 20;

export type BoardCell = PieceType | null;
export type Board = BoardCell[][];

export interface ActivePiece extends PieceState {}

export interface ClearResult {
  id: number;
  lines: number;
  tspin: TSpinKind;
  perfectClear: boolean;
  backToBack: boolean;
  points: number;
  label: string;
}

export interface EngineOptions {
  rng?: () => number;
}

export type GameAction =
  | 'left'
  | 'right'
  | 'rotateCW'
  | 'rotateCCW'
  | 'softDropStart'
  | 'softDropEnd'
  | 'hardDrop'
  | 'hold'
  | 'restart';

function createBoard(): Board {
  return Array.from({ length: BOARD_ROWS }, () => Array<BoardCell>(BOARD_COLS).fill(null));
}

/**
 * Pure, DOM-free Tetris Guideline engine.
 *
 * Time is advanced with update(dtMs), which makes gravity, soft drop and lock
 * delay deterministic and easy to test without a browser.
 */
export class TetrisEngine {
  board: Board;
  active: ActivePiece | null = null;
  queue: PieceType[] = [];
  heldPiece: PieceType | null = null;
  canHold = true;

  score = 0;
  lines = 0;
  level = 1;
  gameOver = false;

  softDropping = false;
  gravityTimer = 0;
  lockTimer = 0;
  lockResets = 0;

  combo = -1;
  backToBack = false;
  lastResult: ClearResult | null = null;

  lastActionWasRotation = false;
  lastKickIndex = -1;

  private readonly rng: () => number;
  private bag: SevenBag;
  private resultId = 0;

  constructor(options: EngineOptions = {}) {
    this.rng = options.rng ?? Math.random;
    this.bag = new SevenBag(this.rng);
    this.board = createBoard();
    this.restart();
  }

  /** Reset all state and start a fresh game. */
  restart(): void {
    this.board = createBoard();
    this.active = null;
    this.queue = [];
    this.heldPiece = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.gameOver = false;
    this.softDropping = false;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.combo = -1;
    this.backToBack = false;
    this.lastResult = null;
    this.lastActionWasRotation = false;
    this.lastKickIndex = -1;
    this.bag = new SevenBag(this.rng);
    this.refillQueue();
    this.spawnNext();
  }

  handleAction(action: GameAction): boolean {
    switch (action) {
      case 'left':
        return this.moveLeft();
      case 'right':
        return this.moveRight();
      case 'rotateCW':
        return this.rotateCW();
      case 'rotateCCW':
        return this.rotateCCW();
      case 'softDropStart':
        this.setSoftDrop(true);
        return true;
      case 'softDropEnd':
        this.setSoftDrop(false);
        return true;
      case 'hardDrop':
        if (this.gameOver) return false;
        this.hardDrop();
        return true;
      case 'hold':
        return this.hold();
      case 'restart':
        if (!this.gameOver) return false;
        this.restart();
        return true;
      default:
        return false;
    }
  }

  /** True when any filled cell of the piece is out of bounds or on a filled cell. */
  collides(piece: PieceState): boolean {
    for (const [cx, cy] of SHAPES[piece.type][piece.rotation]) {
      const x = piece.x + cx;
      const y = piece.y + cy;
      if (x < 0 || x >= BOARD_COLS || y >= BOARD_ROWS) return true;
      if (y >= 0 && this.board[y][x] !== null) return true;
    }
    return false;
  }

  moveLeft(): boolean {
    return this.moveHorizontal(-1);
  }

  moveRight(): boolean {
    return this.moveHorizontal(1);
  }

  rotateCW(): boolean {
    return this.rotate(1);
  }

  rotateCCW(): boolean {
    return this.rotate(-1);
  }

  /**
   * Start or stop soft dropping. Pressing soft drop performs one immediate
   * downward step when possible; while held, gravity runs at 20x speed.
   */
  setSoftDrop(enabled: boolean): void {
    if (!enabled) {
      this.softDropping = false;
      return;
    }

    const piece = this.active;
    if (this.gameOver || !piece) return;
    if (this.softDropping) return;

    this.softDropping = true;
    this.gravityTimer = 0;

    if (this.canMoveDown()) {
      piece.y += 1;
      this.score += 1;
      this.lastActionWasRotation = false;
      this.lockTimer = 0;
      this.lockResets = 0;
    }
  }

  /** Drop the piece straight to the bottom and lock it immediately. */
  hardDrop(): void {
    const piece = this.active;
    if (this.gameOver || !piece) return;

    let distance = 0;
    while (!this.collides({ ...piece, y: piece.y + 1 })) {
      piece.y += 1;
      distance += 1;
    }

    this.lastActionWasRotation = false;
    this.score += distance * 2;
    this.lockPiece();
  }

  /** Hold the active piece (once per drop) and bring the held piece back. */
  hold(): boolean {
    const piece = this.active;
    if (this.gameOver || !piece || !this.canHold) return false;

    const currentType = piece.type;
    let nextType: PieceType;

    if (this.heldPiece === null) {
      this.heldPiece = currentType;
      nextType = this.queue.shift() as PieceType;
      this.refillQueue();
    } else {
      nextType = this.heldPiece;
      this.heldPiece = currentType;
    }

    this.canHold = false;
    this.spawnPiece(nextType);
    return true;
  }

  /** The y position the active piece would land at on a hard drop. */
  getGhostY(): number {
    const piece = this.active;
    if (!piece) return 0;
    let y = piece.y;
    while (!this.collides({ ...piece, y: y + 1 })) y += 1;
    return y;
  }

  /**
   * Advance the game clock. Handles Guideline gravity, soft drop and the
   * 500 ms lock delay with a limit of 15 move/rotation resets.
   */
  update(dtMs: number): void {
    if (this.gameOver || !this.active || !(dtMs > 0)) return;

    let remaining = dtMs;
    let iterations = 0;

    while (remaining > 1e-9 && !this.gameOver && this.active) {
      if (++iterations > 100000) break;

      if (this.canMoveDown()) {
        this.lockTimer = 0;

        const baseInterval = gravityIntervalMs(this.level);
        const interval = this.softDropping
          ? Math.max(baseInterval / SOFT_DROP_FACTOR, 1)
          : baseInterval;
        const needed = Math.max(0, interval - this.gravityTimer);

        if (remaining < needed) {
          this.gravityTimer += remaining;
          remaining = 0;
        } else {
          remaining -= needed;
          this.gravityTimer = 0;
          const piece = this.active;
          piece.y += 1;
          this.lastActionWasRotation = false;
          this.lockTimer = 0;
          this.lockResets = 0;
          if (this.softDropping) this.score += 1;
        }
      } else {
        this.gravityTimer = 0;
        const needed = LOCK_DELAY_MS - this.lockTimer;

        if (remaining < needed) {
          this.lockTimer += remaining;
          remaining = 0;
        } else {
          this.lockTimer = LOCK_DELAY_MS;
          this.lockPiece();
          remaining = 0;
        }
      }
    }
  }

  private moveHorizontal(dx: number): boolean {
    const piece = this.active;
    if (this.gameOver || !piece) return false;

    const moved: ActivePiece = { ...piece, x: piece.x + dx };
    if (this.collides(moved)) return false;

    piece.x += dx;
    this.lastActionWasRotation = false;
    this.onPieceShifted();
    return true;
  }

  private rotate(direction: 1 | -1): boolean {
    const piece = this.active;
    if (this.gameOver || !piece) return false;

    const from = piece.rotation;
    const to = (((from + direction) % 4) + 4) % 4 as Rotation;
    const kicks = getWallKicks(piece.type, from, to);

    for (let i = 0; i < kicks.length; i++) {
      const [dx, dy] = kicks[i];
      const candidate: ActivePiece = {
        type: piece.type,
        rotation: to,
        x: piece.x + dx,
        y: piece.y + dy,
      };

      if (!this.collides(candidate)) {
        piece.rotation = to;
        piece.x = candidate.x;
        piece.y = candidate.y;
        this.lastActionWasRotation = true;
        this.lastKickIndex = i;
        this.onPieceShifted();
        return true;
      }
    }

    return false;
  }

  /**
   * Called after a successful horizontal move or rotation. When the piece is
   * resting on the ground, reset the lock delay up to MAX_LOCK_RESETS times.
   */
  private onPieceShifted(): void {
    if (!this.canMoveDown()) {
      if (this.lockResets < MAX_LOCK_RESETS) {
        this.lockTimer = 0;
        this.lockResets += 1;
      }
    } else {
      // Moving off a ledge clears the timer; the reset counter itself is
      // cleared when the piece actually falls to a lower row.
      this.lockTimer = 0;
    }
  }

  private canMoveDown(): boolean {
    const piece = this.active;
    if (!piece) return false;
    return !this.collides({ ...piece, y: piece.y + 1 });
  }

  private refillQueue(): void {
    while (this.queue.length < NEXT_QUEUE_SIZE) {
      this.queue.push(this.bag.next());
    }
  }

  private spawnNext(): void {
    const type = this.queue.shift() as PieceType;
    this.refillQueue();
    this.canHold = true;
    this.spawnPiece(type);
  }

  private spawnPiece(type: PieceType): void {
    const spawn = SPAWN_POSITIONS[type];
    const piece: ActivePiece = { type, rotation: 0, x: spawn.x, y: spawn.y };
    this.active = piece;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastActionWasRotation = false;
    this.lastKickIndex = -1;

    // Guideline top-out: if the new piece cannot appear, the game ends.
    if (this.collides(piece)) {
      this.gameOver = true;
    }
  }

  private isBlockedCell(x: number, y: number): boolean {
    if (x < 0 || x >= BOARD_COLS || y >= BOARD_ROWS) return true;
    if (y < 0) return false;
    return this.board[y][x] !== null;
  }

  /** Standard three-corner T-spin detection using the last action performed. */
  private detectTSpin(piece: ActivePiece): TSpinKind {
    if (piece.type !== 'T' || !this.lastActionWasRotation) return 'none';

    // Matrix corners: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right.
    const corners: readonly (readonly [number, number])[] = [
      [piece.x, piece.y],
      [piece.x + 2, piece.y],
      [piece.x, piece.y + 2],
      [piece.x + 2, piece.y + 2],
    ];
    const occupied = corners.map(([x, y]) => this.isBlockedCell(x, y));
    if (occupied.filter(Boolean).length < 3) return 'none';

    const frontCorners: Record<Rotation, readonly [number, number]> = {
      0: [0, 1],
      1: [1, 3],
      2: [2, 3],
      3: [0, 2],
    };
    const [a, b] = frontCorners[piece.rotation];
    if ((occupied[a] && occupied[b]) || this.lastKickIndex === 4) return 'full';
    return 'mini';
  }

  private lockPiece(): void {
    const piece = this.active;
    if (!piece) return;

    const tspin = this.detectTSpin(piece);
    const cells = SHAPES[piece.type][piece.rotation];

    for (const [cx, cy] of cells) {
      const x = piece.x + cx;
      const y = piece.y + cy;
      if (y >= 0 && y < BOARD_ROWS && x >= 0 && x < BOARD_COLS) {
        this.board[y][x] = piece.type;
      }
    }

    // Remove completed rows and drop everything above them.
    const remainingRows = this.board.filter((row) => !row.every((cell) => cell !== null));
    const linesCleared = BOARD_ROWS - remainingRows.length;
    while (remainingRows.length < BOARD_ROWS) {
      remainingRows.unshift(Array<BoardCell>(BOARD_COLS).fill(null));
    }
    this.board = remainingRows;

    const perfectClear =
      linesCleared > 0 && this.board.every((row) => row.every((cell) => cell === null));

    this.applyScoring(linesCleared, tspin, perfectClear);

    // Spawn the next piece; a blocked spawn ends the game.
    this.spawnNext();
  }

  private applyScoring(linesCleared: number, tspin: TSpinKind, perfectClear: boolean): void {
    const base = getClearBase(linesCleared, this.level, tspin);
    let points = base.points;
    let b2bApplied = false;

    if (linesCleared > 0) {
      if (base.difficult) {
        if (this.backToBack) {
          points = Math.floor(points * 1.5);
          b2bApplied = true;
        }
        this.backToBack = true;
      } else {
        this.backToBack = false;
      }

      this.combo += 1;
      points += getComboBonus(this.combo, this.level);

      if (perfectClear) {
        points += getPerfectClearBonus(linesCleared, this.level, b2bApplied);
      }
    } else {
      this.combo = -1;
    }

    if (points > 0) {
      this.score += points;
      let label = base.label;
      if (perfectClear) label = label ? `${label} / Perfect Clear` : 'Perfect Clear';
      if (b2bApplied) label = `${label} (B2B)`;
      this.resultId += 1;
      this.lastResult = {
        id: this.resultId,
        lines: linesCleared,
        tspin,
        perfectClear,
        backToBack: b2bApplied,
        points,
        label,
      };
    }

    if (linesCleared > 0) {
      this.lines += linesCleared;
      this.level = levelForLines(this.lines);
    }
  }
}
