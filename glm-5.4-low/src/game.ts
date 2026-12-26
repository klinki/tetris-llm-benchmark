import { SevenBag } from './bag.js';
import { clearLines, collides, createBoard, isBoardEmpty, isOccupied, lockPiece } from './board.js';
import {
  LOCK_DELAY,
  MAX_LOCK_RESETS,
  NEXT_QUEUE_SIZE,
  SPAWN_X,
  SPAWN_Y,
  SOFT_DROP_FACTOR,
} from './constants.js';
import { cellsOf, getKicks } from './pieces.js';
import { ClearResult, gravityInterval, levelForLines, scoreClear, TSpin } from './rules.js';
import { Board, Piece, PieceType } from './types.js';

export type GameState = 'playing' | 'gameover';

/**
 * The complete game simulation. It has no dependency on the DOM, so it can
 * be driven by a browser loop or by headless tests.
 */
export class Game {
  readonly board: Board = createBoard();
  piece: Piece | null = null;
  hold: PieceType | null = null;
  holdUsed = false;
  queue: PieceType[] = [];
  state: GameState = 'playing';

  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  /** Description of the most recent piece lock, for the UI. */
  lastClear: ClearResult | null = null;

  /** Held down: the piece falls SOFT_DROP_FACTOR times faster and scores per row. */
  softDropping = false;

  private readonly bag: SevenBag;
  private gravityTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lowestY = 0;
  private lastMoveWasRotation = false;
  private lastKickIndex = 0;

  constructor(random: () => number = Math.random) {
    this.bag = new SevenBag(random);
    this.reset();
  }

  reset(): void {
    for (let y = 0; y < this.board.length; y++) {
      this.board[y].fill(null);
    }
    this.piece = null;
    this.hold = null;
    this.holdUsed = false;
    this.queue = [];
    this.state = 'playing';
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.lastClear = null;
    this.softDropping = false;
    this.spawn();
  }

  get dropInterval(): number {
    return gravityInterval(this.level);
  }

  /** Seconds until the current piece locks, or null when it is not resting. */
  get lockProgress(): number {
    if (!this.piece || !this.isGrounded()) return 0;
    return Math.min(this.lockTimer / LOCK_DELAY, 1);
  }

  /** Advances the simulation by dt seconds. */
  update(dt: number): void {
    if (this.state !== 'playing' || !this.piece) return;

    const interval = this.softDropping ? this.dropInterval / SOFT_DROP_FACTOR : this.dropInterval;
    this.gravityTimer += dt;
    while (this.gravityTimer >= interval) {
      this.gravityTimer -= interval;
      if (!this.fall()) {
        this.gravityTimer = 0;
        break;
      }
      if (this.softDropping) this.score += 1;
    }

    if (!this.isGrounded()) {
      this.lockTimer = 0;
      return;
    }

    this.lockTimer += dt;
    if (this.lockTimer >= LOCK_DELAY) this.lockCurrentPiece();
  }

  moveLeft(): boolean {
    return this.move(-1);
  }

  moveRight(): boolean {
    return this.move(1);
  }

  move(dx: number): boolean {
    if (!this.canAct() || !this.shift(dx, 0)) return false;
    this.onMoved(false);
    return true;
  }

  /** dir is 1 for clockwise and -1 for counter-clockwise. */
  rotate(dir: 1 | -1): boolean {
    const piece = this.piece;
    if (!piece || this.state !== 'playing' || piece.type === 'O') return false;

    const from = piece.rotation;
    const to = (from + dir + 4) % 4;
    const kicks = getKicks(piece.type, from, to);
    for (let i = 0; i < kicks.length; i++) {
      const [kx, ky] = kicks[i]; // y points up in the kick tables
      const candidate: Piece = { ...piece, rotation: to, x: piece.x + kx, y: piece.y - ky };
      if (collides(this.board, candidate)) continue;
      this.piece = candidate;
      this.lastKickIndex = i;
      this.onMoved(true);
      return true;
    }
    return false;
  }

  /** Drops the piece instantly to the floor, scores 2 points per row and locks it. */
  hardDrop(): void {
    if (!this.canAct()) return;
    let distance = 0;
    while (this.shift(0, 1)) distance++;
    this.score += distance * 2;
    this.lockCurrentPiece();
  }

  holdPiece(): void {
    if (!this.canAct() || this.holdUsed) return;
    const current = this.piece!.type;
    this.holdUsed = true;
    const swap = this.hold;
    this.hold = current;
    this.spawn(swap);
  }

  // --- internals -----------------------------------------------------------

  private canAct(): boolean {
    return this.state === 'playing' && this.piece !== null;
  }

  /** Spawns a piece; passing a type swaps it in from hold instead of using the queue. */
  private spawn(fromHold: PieceType | null = null): void {
    const type = fromHold ?? this.nextFromQueue();
    const piece: Piece = { type, rotation: 0, x: SPAWN_X, y: SPAWN_Y };
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lowestY = SPAWN_Y;
    this.lastMoveWasRotation = false;
    this.piece = piece;
    // Block out: no room to spawn.
    if (collides(this.board, piece)) this.gameOver();
  }

  private nextFromQueue(): PieceType {
    while (this.queue.length <= NEXT_QUEUE_SIZE) this.queue.push(this.bag.next());
    return this.queue.shift()!;
  }

  /** Moves the piece by whole cells when the destination is free. */
  private shift(dx: number, dy: number): boolean {
    const piece = this.piece;
    if (!piece) return false;
    const moved: Piece = { ...piece, x: piece.x + dx, y: piece.y + dy };
    if (collides(this.board, moved)) return false;
    this.piece = moved;
    return true;
  }

  /** Lowers the piece one row by gravity; reaching a new lowest row re-enables lock resets. */
  private fall(): boolean {
    if (!this.shift(0, 1)) return false;
    if (this.piece!.y > this.lowestY) {
      this.lowestY = this.piece!.y;
      this.lockResets = 0;
    }
    return true;
  }

  /** Called after a successful move or rotation requested by the player. */
  private onMoved(wasRotation: boolean): void {
    this.lastMoveWasRotation = wasRotation;
    if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private isGrounded(): boolean {
    const piece = this.piece;
    return piece !== null && collides(this.board, { ...piece, y: piece.y + 1 });
  }

  private lockCurrentPiece(): void {
    const piece = this.piece!;
    const tspin = this.detectTSpin(piece);

    // Lock out: the piece came to rest entirely above the field.
    if (!lockPiece(this.board, piece)) {
      this.gameOver();
      return;
    }

    const lines = clearLines(this.board);
    const perfect = lines > 0 && isBoardEmpty(this.board);
    const clear: ClearResult = { lines, tspin, perfect };
    const result = scoreClear(clear, this.level, this.backToBack);
    this.backToBack = result.backToBack;

    this.combo = lines > 0 ? this.combo + 1 : -1;
    this.score += result.points + Math.max(this.combo, 0) * 50 * this.level;

    this.lines += lines;
    this.level = levelForLines(this.lines);
    this.lastClear = clear;
    this.holdUsed = false;
    this.spawn();
  }

  /** Three-corner rule: the last move was a rotation and 3 of 4 corners around the T are solid. */
  private detectTSpin(piece: Piece): TSpin {
    if (piece.type !== 'T' || !this.lastMoveWasRotation) return 'none';

    const corner = (cx: number, cy: number) => isOccupied(this.board, piece.x + cx, piece.y + cy);
    // Index 0..3: top-left, top-right, bottom-left, bottom-right.
    const corners = [corner(0, 0), corner(2, 0), corner(0, 2), corner(2, 2)];
    if (corners.filter(Boolean).length < 3) return 'none';

    // Corners on the side the T points to; both filled means a full (not mini) T-spin.
    const front: Record<number, [number, number]> = { 0: [0, 1], 1: [0, 2], 2: [2, 3], 3: [1, 3] };
    const [a, b] = front[piece.rotation];
    const full = (corners[a] && corners[b]) || this.lastKickIndex === 4;
    return full ? 'full' : 'mini';
  }

  private gameOver(): void {
    this.state = 'gameover';
    this.piece = null;
    this.softDropping = false;
  }

  /** Board coordinates of every cell of the given piece (used by the renderer). */
  pieceCells(piece: Piece = this.piece!): [number, number][] {
    return cellsOf(piece).map(([cx, cy]) => [piece.x + cx, piece.y + cy]);
  }

  /** Where the current piece would land: its row after a hard drop. */
  ghostY(): number {
    const piece = this.piece;
    if (!piece) return 0;
    let y = piece.y;
    while (!collides(this.board, { ...piece, y: y + 1 })) y++;
    return y;
  }
}
