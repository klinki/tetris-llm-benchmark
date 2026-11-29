import { BagRandomizer } from './randomizer.js';
import { evaluateLockScore, getGravityIntervalMs, getSoftDropIntervalMs } from './rules.js';
import { getShapeCells, getWallKicks } from './tetrominoes.js';
import {
  BUFFER_ROWS,
  COLS,
  LINES_PER_LEVEL,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_QUEUE_SIZE,
  SPAWN_X,
  SPAWN_Y,
  TOTAL_ROWS,
  type ActivePiece,
  type Cell,
  type ClearEvent,
  type Coord,
  type GameOptions,
  type PieceType,
  type RotationDirection,
  type RotationState,
  type TSpinType,
} from './types.js';

export class TetrisGame {
  board: Cell[][] = [];
  activePiece: ActivePiece | null = null;
  holdPiece: PieceType | null = null;
  holdUsed = false;

  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;
  paused = false;
  lastClear: ClearEvent | null = null;

  private readonly randomizer: BagRandomizer;
  private startLevel: number;
  private gravityTimerMs = 0;
  private lockTimerMs = 0;
  private lockResets = 0;
  private lowestY = 0;
  private lastActionWasRotation = false;
  private lastKickIndex = 0;
  private softDropping = false;

  constructor(options: GameOptions = {}) {
    this.randomizer = new BagRandomizer(options.rng);
    this.startLevel = Math.max(1, Math.floor(options.startLevel ?? 1));
    this.reset(this.startLevel);
  }

  reset(startLevel: number = this.startLevel): void {
    this.startLevel = Math.max(1, Math.floor(startLevel));
    this.board = Array.from({ length: TOTAL_ROWS }, () =>
      Array<Cell>(COLS).fill(null),
    );
    this.activePiece = null;
    this.holdPiece = null;
    this.holdUsed = false;

    this.score = 0;
    this.lines = 0;
    this.level = this.startLevel;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.paused = false;
    this.lastClear = null;

    this.gravityTimerMs = 0;
    this.lockTimerMs = 0;
    this.lockResets = 0;
    this.lowestY = 0;
    this.lastActionWasRotation = false;
    this.lastKickIndex = 0;
    this.softDropping = false;

    this.randomizer.reset();
    this.spawn();
  }

  togglePause(): void {
    if (this.gameOver) return;
    this.paused = !this.paused;
  }

  setSoftDrop(enabled: boolean): void {
    this.softDropping = enabled;
  }

  isSoftDropping(): boolean {
    return this.softDropping;
  }

  getLockProgress(): number {
    if (!this.activePiece || !this.isOnGround()) return 0;
    return Math.min(1, this.lockTimerMs / LOCK_DELAY_MS);
  }

  getNextQueue(count: number = NEXT_QUEUE_SIZE): PieceType[] {
    return this.randomizer.peek(count);
  }

  getActiveCells(): Coord[] {
    if (!this.activePiece) return [];
    const { type, x, y, rotation } = this.activePiece;
    return getShapeCells(type, rotation).map(([dx, dy]) => [x + dx, y + dy] as const);
  }

  getGhostY(): number {
    if (!this.activePiece) return 0;
    const { type, x, rotation } = this.activePiece;
    let gy = this.activePiece.y;
    while (this.isValidPosition(type, x, gy + 1, rotation)) {
      gy++;
    }
    return gy;
  }

  getGhostCells(): Coord[] {
    if (!this.activePiece) return [];
    const { type, x, rotation } = this.activePiece;
    const gy = this.getGhostY();
    return getShapeCells(type, rotation).map(([dx, dy]) => [x + dx, gy + dy] as const);
  }

  isOnGround(): boolean {
    if (!this.activePiece) return false;
    const { type, x, y, rotation } = this.activePiece;
    return !this.isValidPosition(type, x, y + 1, rotation);
  }

  isValidPosition(
    type: PieceType,
    x: number,
    y: number,
    rotation: RotationState,
  ): boolean {
    const cells = getShapeCells(type, rotation);
    for (const [dx, dy] of cells) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx < 0 || cx >= COLS || cy < 0 || cy >= TOTAL_ROWS) {
        return false;
      }
      if (this.board[cy]![cx] !== null) {
        return false;
      }
    }
    return true;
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

  softDropStep(): boolean {
    if (!this.canAct()) return false;
    if (this.stepDown()) {
      this.score += 1;
      this.gravityTimerMs = 0;
      return true;
    }
    return false;
  }

  hardDrop(): number {
    if (!this.canAct() || !this.activePiece) return 0;
    const startY = this.activePiece.y;
    const targetY = this.getGhostY();
    const distance = targetY - startY;

    if (distance > 0) {
      this.activePiece.y = targetY;
      this.score += distance * 2;
      this.lastActionWasRotation = false;
    }

    this.lockPiece();
    return distance;
  }

  hold(): boolean {
    if (!this.canAct() || !this.activePiece || this.holdUsed) return false;

    const currentType = this.activePiece.type;
    const heldType = this.holdPiece;
    this.holdPiece = currentType;
    this.holdUsed = true;

    this.spawn(heldType ?? undefined);
    return true;
  }

  tick(deltaMs: number): void {
    if (deltaMs <= 0 || !this.canAct() || !this.activePiece) return;

    let remaining = deltaMs;
    while (remaining > 0 && this.activePiece && !this.gameOver) {
      if (this.isOnGround()) {
        this.gravityTimerMs = 0;
        this.lockTimerMs += remaining;
        remaining = 0;
        if (this.lockTimerMs >= LOCK_DELAY_MS) {
          this.lockPiece();
        }
        break;
      }

      const interval = Math.max(
        0.01,
        this.softDropping
          ? getSoftDropIntervalMs(this.level)
          : getGravityIntervalMs(this.level),
      );
      const needed = interval - this.gravityTimerMs;

      if (remaining >= needed) {
        remaining -= needed;
        this.gravityTimerMs = 0;
        if (this.stepDown() && this.softDropping) {
          this.score += 1;
        }
      } else {
        this.gravityTimerMs += remaining;
        remaining = 0;
      }
    }
  }

  private canAct(): boolean {
    return !this.gameOver && !this.paused && this.activePiece !== null;
  }

  private moveHorizontal(dx: -1 | 1): boolean {
    if (!this.canAct() || !this.activePiece) return false;
    const { type, x, y, rotation } = this.activePiece;
    if (!this.isValidPosition(type, x + dx, y, rotation)) {
      return false;
    }

    const wasGrounded = this.isOnGround();
    this.activePiece.x = x + dx;
    this.lastActionWasRotation = false;
    this.handlePlacementMove(wasGrounded);
    return true;
  }

  private rotate(dir: RotationDirection): boolean {
    if (!this.canAct() || !this.activePiece) return false;
    const { type, x, y, rotation: from } = this.activePiece;
    const to = ((from + dir + 4) % 4) as RotationState;
    const kicks = getWallKicks(type, from, to);

    for (let i = 0; i < kicks.length; i++) {
      const [kx, ky] = kicks[i]!;
      const nx = x + kx;
      const ny = y + ky;
      if (this.isValidPosition(type, nx, ny, to)) {
        const wasGrounded = this.isOnGround();
        this.activePiece.x = nx;
        this.activePiece.y = ny;
        this.activePiece.rotation = to;
        this.lastActionWasRotation = true;
        this.lastKickIndex = i;

        if (ny > this.lowestY) {
          this.lowestY = ny;
          this.lockResets = 0;
          this.lockTimerMs = 0;
        } else {
          this.handlePlacementMove(wasGrounded);
        }
        return true;
      }
    }
    return false;
  }

  private stepDown(): boolean {
    if (!this.activePiece) return false;
    const { type, x, y, rotation } = this.activePiece;
    if (!this.isValidPosition(type, x, y + 1, rotation)) {
      return false;
    }

    this.activePiece.y = y + 1;
    this.lastActionWasRotation = false;

    if (this.activePiece.y > this.lowestY) {
      this.lowestY = this.activePiece.y;
      this.lockResets = 0;
      this.lockTimerMs = 0;
    }
    return true;
  }

  private handlePlacementMove(wasGrounded: boolean): void {
    if (!wasGrounded && this.lockTimerMs === 0) return;

    if (this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimerMs = 0;
      this.lockResets++;
    } else if (this.isOnGround()) {
      this.lockPiece();
    }
  }

  private spawn(forcedType?: PieceType): boolean {
    const type = forcedType ?? this.randomizer.next();
    if (!this.isValidPosition(type, SPAWN_X, SPAWN_Y, 0)) {
      this.activePiece = null;
      this.gameOver = true;
      return false;
    }

    let y = SPAWN_Y;
    // Guideline: piece spawns in buffer rows 21-22 and immediately drops 1 row if unobstructed.
    if (this.isValidPosition(type, SPAWN_X, SPAWN_Y + 1, 0)) {
      y = SPAWN_Y + 1;
    }

    this.activePiece = { type, x: SPAWN_X, y, rotation: 0 };
    this.gravityTimerMs = 0;
    this.lockTimerMs = 0;
    this.lockResets = 0;
    this.lowestY = y;
    this.lastActionWasRotation = false;
    this.lastKickIndex = 0;
    return true;
  }

  private detectTSpin(): TSpinType {
    if (!this.activePiece || this.activePiece.type !== 'T' || !this.lastActionWasRotation) {
      return 'none';
    }

    const { x, y, rotation } = this.activePiece;
    const tl = this.isCornerOccupied(x, y);
    const tr = this.isCornerOccupied(x + 2, y);
    const bl = this.isCornerOccupied(x, y + 2);
    const br = this.isCornerOccupied(x + 2, y + 2);

    const occupiedCount = Number(tl) + Number(tr) + Number(bl) + Number(br);
    if (occupiedCount < 3) return 'none';

    let frontOccupied = false;
    if (rotation === 0) frontOccupied = tl && tr;
    else if (rotation === 1) frontOccupied = tr && br;
    else if (rotation === 2) frontOccupied = bl && br;
    else frontOccupied = tl && bl;

    // 5th SRS kick (index 4, the ±1,±2 kick) always upgrades T-Spin Mini to full T-Spin.
    if (frontOccupied || this.lastKickIndex === 4) {
      return 'full';
    }
    return 'mini';
  }

  private isCornerOccupied(cx: number, cy: number): boolean {
    if (cx < 0 || cx >= COLS || cy < 0 || cy >= TOTAL_ROWS) return true;
    return this.board[cy]![cx] !== null;
  }

  private lockPiece(): void {
    if (!this.activePiece) return;

    const tSpin = this.detectTSpin();
    const cells = this.getActiveCells();
    const pieceType = this.activePiece.type;

    for (const [cx, cy] of cells) {
      if (cy >= 0 && cy < TOTAL_ROWS && cx >= 0 && cx < COLS) {
        this.board[cy]![cx] = pieceType;
      }
    }

    // Guideline Lock Out: piece locked completely above the visible playfield.
    const lockedOut = cells.every(([, cy]) => cy < BUFFER_ROWS);
    if (lockedOut) {
      this.activePiece = null;
      this.gameOver = true;
      return;
    }

    const cleared = this.clearFullLines();
    const perfectClear = cleared > 0 && this.isBoardEmpty();

    if (cleared > 0) {
      this.combo = this.combo + 1;
    } else {
      this.combo = -1;
    }

    const { event, nextBackToBack } = evaluateLockScore({
      lines: cleared,
      tSpin,
      level: this.level,
      backToBackActive: this.backToBack,
      combo: Math.max(0, this.combo),
      perfectClear,
    });

    this.backToBack = nextBackToBack;
    if (event) {
      this.score += event.points;
      this.lastClear = event;
    }

    if (cleared > 0) {
      this.lines += cleared;
      this.level = Math.max(
        this.startLevel,
        Math.floor(this.lines / LINES_PER_LEVEL) + 1,
      );
    }

    this.holdUsed = false;
    this.spawn();
  }

  private clearFullLines(): number {
    const remaining: Cell[][] = [];
    let cleared = 0;

    for (let row = 0; row < TOTAL_ROWS; row++) {
      const line = this.board[row]!;
      if (line.every((cell) => cell !== null)) {
        cleared++;
      } else {
        remaining.push(line);
      }
    }

    if (cleared > 0) {
      const emptyRows: Cell[][] = Array.from({ length: cleared }, () =>
        Array<Cell>(COLS).fill(null),
      );
      this.board = [...emptyRows, ...remaining];
    }

    return cleared;
  }

  private isBoardEmpty(): boolean {
    for (let row = 0; row < TOTAL_ROWS; row++) {
      const line = this.board[row]!;
      for (let col = 0; col < COLS; col++) {
        if (line[col] !== null) return false;
      }
    }
    return true;
  }
}
