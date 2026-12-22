import { Bag } from './bag.js';
import { Board, BUFFER_ROWS } from './board.js';
import {
  rotationCandidates,
  shapeOf,
  type Piece,
  type PieceType,
  type Point,
  type RotationDirection,
} from './pieces.js';
import { gravityInterval, Scoring, type TSpin } from './scoring.js';

export type GameStatus = 'playing' | 'paused' | 'over';

export const NEXT_COUNT = 6;
export const LOCK_DELAY = 500;
/** Moves and rotations that may restart the lock delay before a piece locks. */
export const MAX_LOCK_RESETS = 15;

const SPAWN_X = 3;
const SPAWN_Y = BUFFER_ROWS - 2;
const SOFT_DROP_SPEEDUP = 20;
const SOFT_DROP_POINTS = 1;
const HARD_DROP_POINTS = 2;

/** Corners of the T piece's bounding box, clockwise. Corners r and r + 1 are in front. */
const T_CORNERS: readonly Point[] = [[0, 0], [2, 0], [2, 2], [0, 2]];

/** Game rules and state, independent of the browser. */
export class Game {
  board!: Board;
  scoring!: Scoring;
  piece!: Piece;
  held: PieceType | null = null;
  canHold = true;
  status: GameStatus = 'playing';
  /** Increases on every visible change, so the view knows when to redraw. */
  revision = 0;

  private bag!: Bag;
  private softDropping = false;
  private fallTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private hasLanded = false;
  private lowestY = 0;
  /** Index of the wall kick used if the last move was a rotation, otherwise null. */
  private lastKick: number | null = null;

  constructor(private readonly random: () => number = Math.random) {
    this.start();
  }

  get next(): readonly PieceType[] {
    return this.bag.peek(NEXT_COUNT);
  }

  get ghost(): Piece {
    return this.board.landingPosition(this.piece);
  }

  /** Advances the game by the given number of milliseconds. */
  update(elapsed: number): void {
    if (this.status !== 'playing') return;

    if (this.isGrounded()) {
      this.lockTimer += elapsed;
      if (this.lockTimer >= LOCK_DELAY || this.lockResets >= MAX_LOCK_RESETS) this.lock();
      return;
    }

    const interval = this.fallInterval();
    this.fallTimer += elapsed;
    while (this.fallTimer >= interval && this.fall()) {
      this.fallTimer -= interval;
      if (this.softDropping) this.scoring.addDrop(1, SOFT_DROP_POINTS);
    }
    if (this.isGrounded()) this.fallTimer = 0;
  }

  move(dx: 1 | -1): void {
    if (this.status !== 'playing') return;
    const moved = { ...this.piece, x: this.piece.x + dx };
    if (this.board.fits(moved)) this.applyPlayerMove(moved, null);
  }

  rotate(direction: RotationDirection): void {
    if (this.status !== 'playing' || this.piece.type === 'O') return;
    const candidates = rotationCandidates(this.piece, direction);
    const kick = candidates.findIndex((candidate) => this.board.fits(candidate));
    if (kick !== -1) this.applyPlayerMove(candidates[kick], kick);
  }

  setSoftDrop(active: boolean): void {
    this.softDropping = active;
    // Time collected at normal speed must not turn into several soft dropped rows.
    this.fallTimer = Math.min(this.fallTimer, this.fallInterval());
  }

  hardDrop(): void {
    if (this.status !== 'playing') return;
    const landed = this.ghost;
    const distance = landed.y - this.piece.y;
    if (distance > 0) {
      this.piece = landed;
      this.lastKick = null;
      this.scoring.addDrop(distance, HARD_DROP_POINTS);
    }
    this.lock();
  }

  hold(): void {
    if (this.status !== 'playing' || !this.canHold) return;
    const swapped = this.held ?? this.bag.next();
    this.held = this.piece.type;
    this.canHold = false;
    this.spawn(swapped);
  }

  pause(): void {
    if (this.status === 'playing') this.setStatus('paused');
  }

  togglePause(): void {
    if (this.status === 'paused') this.setStatus('playing');
    else this.pause();
  }

  /** Starts a new game, but only once the current one is over. */
  restart(): void {
    if (this.status === 'over') this.start();
  }

  private start(): void {
    this.board = new Board();
    this.scoring = new Scoring();
    this.bag = new Bag(this.random);
    this.held = null;
    this.canHold = true;
    this.setStatus('playing');
    this.spawn(this.bag.next());
  }

  private setStatus(status: GameStatus): void {
    this.status = status;
    this.revision++;
  }

  private spawn(type: PieceType): void {
    this.piece = { type, rotation: 0, x: SPAWN_X, y: SPAWN_Y };
    this.lowestY = SPAWN_Y;
    this.fallTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.hasLanded = false;
    this.lastKick = null;
    this.revision++;

    if (this.board.fits(this.piece)) this.fall();
    else this.setStatus('over'); // Block out
  }

  private fallInterval(): number {
    const interval = gravityInterval(this.scoring.level);
    return this.softDropping ? interval / SOFT_DROP_SPEEDUP : interval;
  }

  private isGrounded(): boolean {
    return !this.board.fits({ ...this.piece, y: this.piece.y + 1 });
  }

  /** Moves the piece one row down if possible. */
  private fall(): boolean {
    const moved = { ...this.piece, y: this.piece.y + 1 };
    if (!this.board.fits(moved)) return false;
    this.setPiece(moved, null);
    return true;
  }

  private applyPlayerMove(piece: Piece, kick: number | null): void {
    // Once landed, each move restarts the lock delay but uses up one reset.
    if (this.hasLanded) {
      this.lockResets++;
      this.lockTimer = 0;
    }
    this.setPiece(piece, kick);
  }

  private setPiece(piece: Piece, kick: number | null): void {
    this.piece = piece;
    this.lastKick = kick;
    this.revision++;
    if (piece.y > this.lowestY) {
      this.lowestY = piece.y;
      this.lockTimer = 0;
      this.lockResets = 0;
      this.hasLanded = false;
    }
    if (this.isGrounded()) this.hasLanded = true;
  }

  private lock(): void {
    const { piece, board } = this;
    const tSpin = this.detectTSpin();
    board.place(piece);
    const lines = board.clearLines();
    this.scoring.addLock(lines, tSpin, lines > 0 && board.isEmpty());
    this.canHold = true;

    const isAboveField = shapeOf(piece.type, piece.rotation).every(
      ([, y]) => piece.y + y < BUFFER_ROWS,
    );
    if (isAboveField && lines === 0) this.setStatus('over'); // Lock out
    else this.spawn(this.bag.next());
  }

  /** Three-corner rule; both front corners or the last wall kick make it a full T-spin. */
  private detectTSpin(): TSpin {
    const { type, rotation, x, y } = this.piece;
    if (type !== 'T' || this.lastKick === null) return 'none';

    const occupied = T_CORNERS.map(([dx, dy]) => this.board.isOccupied(x + dx, y + dy));
    if (occupied.filter(Boolean).length < 3) return 'none';

    const isFrontFilled = occupied[rotation] && occupied[(rotation + 1) % 4];
    return isFrontFilled || this.lastKick === 4 ? 'full' : 'mini';
  }
}
