import { Board } from './board.js';
import {
  HIDDEN_HEIGHT,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  MIN_DROP_INTERVAL_MS,
  NEXT_QUEUE_SIZE,
  SOFT_DROP_FACTOR,
} from './constants.js';
import { pieceCells, spawnPiece, type Piece } from './piece.js';
import { SevenBag, type Rng } from './randomizer.js';
import { gravityIntervalMs, Scorer } from './scoring.js';
import { kicksFor, type PieceType, type Rotation } from './tetrominoes.js';
import { detectTSpin } from './tspin.js';

export type Status = 'playing' | 'paused' | 'over';

/**
 * The whole game, with no browser code in it: time passes through `update` and
 * the player acts through the methods below, so it also runs headless.
 */
export class Tetris {
  readonly board = new Board();
  readonly scorer = new Scorer();
  /** The upcoming shapes, nearest first. */
  readonly queue: PieceType[] = [];
  /** The shape parked with hold, if any. */
  hold: PieceType | null = null;
  /** The shape currently falling. */
  piece: Piece;
  status: Status = 'playing';

  private bag: SevenBag;
  private holdUsed = false;
  private softDropping = false;
  private fallTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lowestY = 0;
  private lastMoveWasTurn = false;
  private lastKickIndex = -1;

  constructor(private readonly rng: Rng = Math.random) {
    this.bag = new SevenBag(rng);
    this.piece = spawnPiece(this.takeFromQueue());
    this.resetPieceTimers();
  }

  /** Clears the field and starts a fresh game. */
  restart(): void {
    this.board.reset();
    this.scorer.reset();
    this.bag = new SevenBag(this.rng);
    this.queue.length = 0;
    this.hold = null;
    this.holdUsed = false;
    this.softDropping = false;
    this.status = 'playing';
    this.spawn(this.takeFromQueue());
  }

  togglePause(): void {
    if (this.status === 'playing') this.status = 'paused';
    else if (this.status === 'paused') this.status = 'playing';
  }

  /** Whether hold may still be used with the current piece. */
  get holdAvailable(): boolean {
    return !this.holdUsed;
  }

  /** The falling piece as it would land if dropped now. */
  ghost(): Piece {
    return { ...this.piece, y: this.piece.y + this.dropDistance() };
  }

  /** Advances gravity and the lock delay by the time since the last call. */
  update(dtMs: number): void {
    let remaining = dtMs;

    // Spend the frame on whichever timer is running: the lock delay while the
    // piece rests on something, gravity while it is in the air.
    while (remaining > 0 && this.status === 'playing') {
      if (this.isGrounded()) {
        const untilLock =
          this.lockResets >= MAX_LOCK_RESETS ? 0 : LOCK_DELAY_MS - this.lockTimer;
        if (remaining < untilLock) {
          this.lockTimer += remaining;
          return;
        }
        remaining -= untilLock;
        this.lock();
        continue;
      }

      const untilFall = this.dropInterval() - this.fallTimer;
      if (remaining < untilFall) {
        this.fallTimer += remaining;
        return;
      }
      remaining -= untilFall;
      this.fallTimer = 0;
      this.move(0, 1);
      if (this.softDropping) this.scorer.addSoftDrop(1);
    }
  }

  moveLeft(): boolean {
    return this.shift(-1);
  }

  moveRight(): boolean {
    return this.shift(1);
  }

  rotateClockwise(): boolean {
    return this.turn(true);
  }

  rotateCounterClockwise(): boolean {
    return this.turn(false);
  }

  /** While active, the piece falls SOFT_DROP_FACTOR times faster and earns a point per row. */
  setSoftDrop(active: boolean): void {
    this.softDropping = active;
  }

  /** Drops the piece straight down and locks it where it lands. */
  hardDrop(): void {
    if (this.status !== 'playing') return;
    const rows = this.dropDistance();
    if (rows > 0) {
      this.piece = { ...this.piece, y: this.piece.y + rows };
      this.scorer.addHardDrop(rows);
    }
    // A turn followed by a hard drop still counts for a T-spin, so the
    // "last move was a turn" flag deliberately survives the drop.
    this.lock();
  }

  /** Parks the falling shape, or swaps it with the parked one. Usable once per piece. */
  holdPiece(): boolean {
    if (this.status !== 'playing' || this.holdUsed) return false;
    const incoming = this.hold ?? this.takeFromQueue();
    this.hold = this.piece.type;
    this.holdUsed = true;
    this.spawn(incoming);
    return true;
  }

  private takeFromQueue(): PieceType {
    // Hold one piece more than the queue shows, so taking one leaves the display full.
    while (this.queue.length <= NEXT_QUEUE_SIZE) this.queue.push(this.bag.next());
    return this.queue.shift() as PieceType;
  }

  private spawn(type: PieceType): void {
    this.piece = spawnPiece(type);
    this.resetPieceTimers();
    // Block out: a shape that cannot even appear ends the game.
    if (this.board.collides(pieceCells(this.piece))) this.status = 'over';
  }

  private resetPieceTimers(): void {
    this.fallTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lowestY = this.piece.y;
    this.lastMoveWasTurn = false;
    this.lastKickIndex = -1;
  }

  private dropInterval(): number {
    const gravity = gravityIntervalMs(this.scorer.level);
    if (!this.softDropping) return gravity;
    return Math.max(MIN_DROP_INTERVAL_MS, gravity / SOFT_DROP_FACTOR);
  }

  private isGrounded(): boolean {
    return this.board.collides(pieceCells({ ...this.piece, y: this.piece.y + 1 }));
  }

  /** How many rows the falling piece can still drop. */
  private dropDistance(): number {
    let rows = 0;
    while (!this.board.collides(pieceCells({ ...this.piece, y: this.piece.y + rows + 1 }))) rows++;
    return rows;
  }

  /** Slides the falling piece, if it fits. */
  private move(dx: number, dy: number): boolean {
    const moved: Piece = { ...this.piece, x: this.piece.x + dx, y: this.piece.y + dy };
    if (this.board.collides(pieceCells(moved))) return false;
    this.piece = moved;
    this.lastMoveWasTurn = false;
    // Reaching a new lowest row refreshes the lock delay, so a piece can be
    // walked down a staircase instead of locking where it first landed.
    if (moved.y > this.lowestY) {
      this.lowestY = moved.y;
      this.lockTimer = 0;
      this.lockResets = 0;
    }
    return true;
  }

  private shift(dx: number): boolean {
    if (this.status !== 'playing' || !this.move(dx, 0)) return false;
    this.restartLockDelay();
    return true;
  }

  /** Turns the falling piece by one quarter turn, clockwise or anti-clockwise, trying the SRS kicks in order. */
  private turn(clockwise: boolean): boolean {
    if (this.status !== 'playing') return false;
    const from = this.piece.rotation;
    const to = ((from + (clockwise ? 1 : 3)) % 4) as Rotation;
    const kicks = kicksFor(this.piece.type, from, clockwise);

    for (let index = 0; index < kicks.length; index++) {
      const [dx, dy] = kicks[index];
      const turned: Piece = { ...this.piece, rotation: to, x: this.piece.x + dx, y: this.piece.y + dy };
      if (this.board.collides(pieceCells(turned))) continue;
      this.piece = turned;
      this.lastMoveWasTurn = true;
      this.lastKickIndex = index;
      this.restartLockDelay();
      return true;
    }
    return false;
  }

  /** Moving or turning on the ground restarts the lock delay, but only so many times. */
  private restartLockDelay(): void {
    if (!this.isGrounded() || this.lockResets >= MAX_LOCK_RESETS) return;
    this.lockTimer = 0;
    this.lockResets++;
  }

  private lock(): void {
    const cells = pieceCells(this.piece);
    const tSpin = detectTSpin(this.board, this.piece, this.lastMoveWasTurn, this.lastKickIndex);
    // Lock out: a piece that comes to rest entirely above the field ends the game.
    const lockedOut = cells.every(([, y]) => y < HIDDEN_HEIGHT);

    this.board.lock(cells, this.piece.type);
    const lines = this.board.clearFullRows();
    this.scorer.addLock(lines, tSpin, lines > 0 && this.board.isEmpty());

    if (lockedOut) {
      this.status = 'over';
      return;
    }
    this.holdUsed = false;
    this.spawn(this.takeFromQueue());
  }
}
