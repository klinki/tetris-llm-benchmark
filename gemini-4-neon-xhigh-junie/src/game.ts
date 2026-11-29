import { BagRandomizer } from './randomizer.js';
import {
  calculatePlacementScore,
  getGravityIntervalMs,
  getSoftDropIntervalMs,
} from './scoring.js';
import { getWallKicks, PIECE_SHAPES, T_CORNERS } from './tetrominoes.js';
import {
  BOARD_COLS,
  BUFFER_ROWS,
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
  type Rotation,
  type RotationDirection,
  type TopOutReason,
  type TSpinType,
} from './types.js';

export class TetrisGame {
  public board: Cell[][] = [];
  public activePiece: ActivePiece | null = null;
  public holdPiece: PieceType | null = null;
  public canHold = true;

  public score = 0;
  public lines = 0;
  public level = 1;
  public combo = -1;
  public backToBack = false;

  public gameOver = false;
  public topOutReason: TopOutReason = 'none';
  public paused = false;
  public softDropping = false;

  public lastClearEvent: ClearEvent | null = null;
  public eventId = 0;

  private readonly startLevel: number;
  private readonly randomizer: BagRandomizer;

  private gravityTimerMs = 0;
  private lockTimerMs = 0;
  private lockMoveResets = 0;
  private lockActive = false;
  private lowestRowReached = SPAWN_Y;
  private lastMoveWasRotation = false;
  private lastKickIndex = 0;

  constructor(options: GameOptions = {}) {
    this.startLevel = Math.max(1, Math.floor(options.startLevel ?? 1));
    this.randomizer = new BagRandomizer(options.rng);
    this.restart();
  }

  public restart(): void {
    this.board = Array.from({ length: TOTAL_ROWS }, () =>
      Array<Cell>(BOARD_COLS).fill(null),
    );
    this.activePiece = null;
    this.holdPiece = null;
    this.canHold = true;

    this.score = 0;
    this.lines = 0;
    this.level = this.startLevel;
    this.combo = -1;
    this.backToBack = false;

    this.gameOver = false;
    this.topOutReason = 'none';
    this.paused = false;
    this.softDropping = false;

    this.lastClearEvent = null;
    this.eventId = 0;

    this.gravityTimerMs = 0;
    this.lockTimerMs = 0;
    this.lockMoveResets = 0;
    this.lockActive = false;
    this.lowestRowReached = SPAWN_Y;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;

    this.randomizer.reset();
    this.spawnPiece();
  }

  public togglePause(): boolean {
    if (this.gameOver) {
      return false;
    }
    this.paused = !this.paused;
    if (this.paused) {
      this.softDropping = false;
    }
    return this.paused;
  }

  public getNextQueue(count: number = NEXT_QUEUE_SIZE): PieceType[] {
    return this.randomizer.peek(count);
  }

  public getGravityIntervalMs(): number {
    return getGravityIntervalMs(this.level);
  }

  public getLockProgress(): number {
    if (!this.activePiece || !this.isGrounded()) {
      return 0;
    }
    return Math.min(1, this.lockTimerMs / LOCK_DELAY_MS);
  }

  public getLockMoveResets(): number {
    return this.lockMoveResets;
  }

  public isGrounded(): boolean {
    if (!this.activePiece) {
      return false;
    }
    return !this.canPlace(
      this.activePiece.type,
      this.activePiece.x,
      this.activePiece.y + 1,
      this.activePiece.rotation,
    );
  }

  public canPlace(
    type: PieceType,
    x: number,
    y: number,
    rotation: Rotation,
  ): boolean {
    const shape = PIECE_SHAPES[type][rotation];
    for (const [cx, cy] of shape) {
      const bx = x + cx;
      const by = y + cy;
      if (bx < 0 || bx >= BOARD_COLS || by >= TOTAL_ROWS) {
        return false;
      }
      if (by >= 0 && this.board[by][bx] !== null) {
        return false;
      }
    }
    return true;
  }

  public getActiveCells(): Coord[] {
    if (!this.activePiece) {
      return [];
    }
    const { type, x, y, rotation } = this.activePiece;
    return PIECE_SHAPES[type][rotation].map(([cx, cy]) => [x + cx, y + cy] as const);
  }

  public getGhostY(): number {
    if (!this.activePiece) {
      return 0;
    }
    const { type, x, rotation } = this.activePiece;
    let y = this.activePiece.y;
    while (this.canPlace(type, x, y + 1, rotation)) {
      y += 1;
    }
    return y;
  }

  public getGhostCells(): Coord[] {
    if (!this.activePiece) {
      return [];
    }
    const { type, x, rotation } = this.activePiece;
    const ghostY = this.getGhostY();
    return PIECE_SHAPES[type][rotation].map(
      ([cx, cy]) => [x + cx, ghostY + cy] as const,
    );
  }

  public moveLeft(): boolean {
    return this.moveHorizontal(-1);
  }

  public moveRight(): boolean {
    return this.moveHorizontal(1);
  }

  public rotateCW(): boolean {
    return this.rotate(1);
  }

  public rotateCCW(): boolean {
    return this.rotate(-1);
  }

  public setSoftDrop(active: boolean): void {
    if (this.gameOver || this.paused) {
      this.softDropping = false;
      return;
    }
    if (active && !this.softDropping) {
      this.softDropping = true;
      this.softDropStep();
    } else if (!active) {
      this.softDropping = false;
    }
  }

  public softDropStep(): boolean {
    if (this.gameOver || this.paused || !this.activePiece) {
      return false;
    }
    if (this.stepDown(true)) {
      this.gravityTimerMs = 0;
      return true;
    }
    return false;
  }

  public hardDrop(): number {
    if (this.gameOver || this.paused || !this.activePiece) {
      return 0;
    }
    const ghostY = this.getGhostY();
    const distance = ghostY - this.activePiece.y;
    if (distance > 0) {
      this.activePiece.y = ghostY;
      this.score += distance * 2;
      this.lastMoveWasRotation = false;
      this.lastKickIndex = 0;
    }
    this.lockActivePiece();
    return distance;
  }

  public hold(): boolean {
    if (this.gameOver || this.paused || !this.activePiece || !this.canHold) {
      return false;
    }
    const currentType = this.activePiece.type;
    const previousHeld = this.holdPiece;
    this.holdPiece = currentType;
    this.canHold = false;

    if (previousHeld !== null) {
      this.spawnPiece(previousHeld);
    } else {
      this.spawnPiece();
    }
    return true;
  }

  public tick(dtMs: number): void {
    if (this.gameOver || this.paused || !this.activePiece || dtMs <= 0) {
      return;
    }

    let remaining = dtMs;
    while (remaining > 0 && !this.gameOver && this.activePiece) {
      if (this.isGrounded()) {
        this.lockActive = true;
        this.gravityTimerMs = 0;
        const timeToLock = Math.max(0, LOCK_DELAY_MS - this.lockTimerMs);
        if (remaining >= timeToLock) {
          remaining -= timeToLock;
          this.lockActivePiece();
        } else {
          this.lockTimerMs += remaining;
          remaining = 0;
        }
      } else {
        this.lockTimerMs = 0;
        const interval = this.softDropping
          ? getSoftDropIntervalMs(this.level)
          : getGravityIntervalMs(this.level);
        const timeToFall = Math.max(0, interval - this.gravityTimerMs);
        if (remaining >= timeToFall) {
          remaining -= timeToFall;
          this.gravityTimerMs = 0;
          this.stepDown(this.softDropping);
        } else {
          this.gravityTimerMs += remaining;
          remaining = 0;
        }
      }
    }
  }

  private moveHorizontal(dx: number): boolean {
    if (this.gameOver || this.paused || !this.activePiece) {
      return false;
    }
    const { type, x, y, rotation } = this.activePiece;
    if (!this.canPlace(type, x + dx, y, rotation)) {
      return false;
    }
    this.activePiece.x += dx;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    this.onManipulate();
    return true;
  }

  private rotate(direction: RotationDirection): boolean {
    if (this.gameOver || this.paused || !this.activePiece) {
      return false;
    }
    const { type, x, y, rotation: from } = this.activePiece;
    const to = (((from + direction) % 4) + 4) % 4 as Rotation;
    const kicks = getWallKicks(type, from, to);

    for (let i = 0; i < kicks.length; i++) {
      const [kx, ky] = kicks[i];
      const nextX = x + kx;
      const nextY = y + ky;
      if (this.canPlace(type, nextX, nextY, to)) {
        this.activePiece.x = nextX;
        this.activePiece.y = nextY;
        this.activePiece.rotation = to;
        this.lastMoveWasRotation = true;
        this.lastKickIndex = i;

        if (nextY > this.lowestRowReached) {
          this.lowestRowReached = nextY;
          this.lockMoveResets = 0;
          this.lockActive = false;
          this.lockTimerMs = 0;
        }

        this.onManipulate();
        return true;
      }
    }

    return false;
  }

  private stepDown(awardSoftDropPoint: boolean): boolean {
    if (!this.activePiece) {
      return false;
    }
    const { type, x, y, rotation } = this.activePiece;
    if (!this.canPlace(type, x, y + 1, rotation)) {
      return false;
    }

    this.activePiece.y += 1;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;

    if (awardSoftDropPoint) {
      this.score += 1;
    }

    if (this.activePiece.y > this.lowestRowReached) {
      this.lowestRowReached = this.activePiece.y;
      this.lockMoveResets = 0;
      this.lockActive = false;
      this.lockTimerMs = 0;
    }

    if (this.isGrounded()) {
      this.lockActive = true;
    }

    return true;
  }

  private onManipulate(): void {
    const grounded = this.isGrounded();
    if (this.lockActive) {
      if (this.lockMoveResets < MAX_LOCK_RESETS) {
        this.lockMoveResets += 1;
        this.lockTimerMs = 0;
      } else if (grounded) {
        this.lockActivePiece();
      }
    } else if (grounded) {
      this.lockActive = true;
      this.lockTimerMs = 0;
    }
  }

  private spawnPiece(explicitType?: PieceType): boolean {
    const type = explicitType ?? this.randomizer.next();
    const piece: ActivePiece = {
      type,
      x: SPAWN_X,
      y: SPAWN_Y,
      rotation: 0,
    };

    if (!this.canPlace(piece.type, piece.x, piece.y, piece.rotation)) {
      this.activePiece = null;
      this.gameOver = true;
      this.topOutReason = 'block-out';
      return false;
    }

    // Tetris Guideline: newly spawned piece immediately drops 1 row if unobstructed.
    if (this.canPlace(piece.type, piece.x, piece.y + 1, piece.rotation)) {
      piece.y += 1;
    }

    this.activePiece = piece;
    this.gravityTimerMs = 0;
    this.lockTimerMs = 0;
    this.lockMoveResets = 0;
    this.lowestRowReached = piece.y;
    this.lockActive = this.isGrounded();
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    return true;
  }

  private lockActivePiece(): void {
    if (!this.activePiece) {
      return;
    }
    const piece = this.activePiece;
    const tSpin = this.detectTSpin(piece);
    const shape = PIECE_SHAPES[piece.type][piece.rotation];

    let allAboveSkyline = true;
    for (const [cx, cy] of shape) {
      const bx = piece.x + cx;
      const by = piece.y + cy;
      if (by >= BUFFER_ROWS) {
        allAboveSkyline = false;
      }
      if (by >= 0 && by < TOTAL_ROWS && bx >= 0 && bx < BOARD_COLS) {
        this.board[by][bx] = piece.type;
      }
    }

    const cleared = this.clearFullLines();
    const calc = calculatePlacementScore(
      cleared,
      tSpin,
      this.level,
      this.backToBack,
      this.combo,
    );

    this.score += calc.points;
    this.backToBack = calc.nextBackToBack;
    this.combo = calc.nextCombo;
    if (calc.event) {
      this.lastClearEvent = calc.event;
      this.eventId += 1;
    }

    if (cleared > 0) {
      this.lines += cleared;
      this.level = this.startLevel + Math.floor(this.lines / LINES_PER_LEVEL);
    }

    if (allAboveSkyline && cleared === 0) {
      this.activePiece = null;
      this.gameOver = true;
      this.topOutReason = 'lock-out';
      return;
    }

    this.canHold = true;
    this.spawnPiece();
  }

  private clearFullLines(): number {
    const remaining: Cell[][] = [];
    let cleared = 0;

    for (let row = 0; row < TOTAL_ROWS; row++) {
      if (this.board[row].every((cell) => cell !== null)) {
        cleared += 1;
      } else {
        remaining.push(this.board[row]);
      }
    }

    while (remaining.length < TOTAL_ROWS) {
      remaining.unshift(Array<Cell>(BOARD_COLS).fill(null));
    }

    this.board = remaining;
    return cleared;
  }

  private detectTSpin(piece: ActivePiece): TSpinType {
    if (piece.type !== 'T' || !this.lastMoveWasRotation) {
      return 'none';
    }

    const { front, back } = T_CORNERS[piece.rotation];
    const frontOccupied = front.reduce(
      (acc, [cx, cy]) => acc + (this.isCornerOccupied(piece.x + cx, piece.y + cy) ? 1 : 0),
      0,
    );
    const backOccupied = back.reduce(
      (acc, [cx, cy]) => acc + (this.isCornerOccupied(piece.x + cx, piece.y + cy) ? 1 : 0),
      0,
    );

    if (frontOccupied + backOccupied < 3) {
      return 'none';
    }
    if (frontOccupied === 2 || this.lastKickIndex === 4) {
      return 'full';
    }
    return 'mini';
  }

  private isCornerOccupied(x: number, y: number): boolean {
    if (x < 0 || x >= BOARD_COLS || y >= TOTAL_ROWS) {
      return true;
    }
    if (y < 0) {
      return false;
    }
    return this.board[y][x] !== null;
  }
}
