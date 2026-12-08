import { Bag } from "./bag.js";
import { Board, COLS, HIDDEN_ROWS } from "./board.js";
import {
  kicksFor,
  pieceCells,
  spawnPiece,
  type Piece,
  type PieceType,
  type Rotation,
} from "./piece.js";
import {
  detectTSpin,
  gravityIntervalMs,
  isDifficultClear,
  levelForLines,
  lineClearPoints,
} from "./scoring.js";

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const NEXT_QUEUE_SIZE = 5;

export type GameState = "playing" | "gameover";

export class Game {
  readonly board = new Board();
  private readonly bag: Bag;

  current: Piece | null = null;
  hold: PieceType | null = null;
  holdUsed = false;
  nextQueue: PieceType[] = [];
  state: GameState = "playing";
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;

  private gravityAccumulator = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private grounded = false;
  private lastActionWasRotation = false;

  constructor(rng?: () => number) {
    this.bag = new Bag(rng);
    this.reset();
  }

  reset(): void {
    this.board.reset();
    this.current = null;
    this.hold = null;
    this.holdUsed = false;
    this.nextQueue = [];
    this.state = "playing";
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.grounded = false;
    this.lastActionWasRotation = false;
    this.spawnNext();
  }

  update(dtMs: number): void {
    if (this.state !== "playing" || !this.current) return;

    const interval = gravityIntervalMs(this.level);
    this.gravityAccumulator += dtMs;
    while (this.gravityAccumulator >= interval) {
      this.gravityAccumulator -= interval;
      if (!this.tryMove(0, 1)) {
        this.grounded = true;
        break;
      }
    }

    if (this.grounded) {
      this.lockTimer += dtMs;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lock();
    }
  }

  moveLeft(): boolean {
    return this.tryMove(-1, 0);
  }

  moveRight(): boolean {
    return this.tryMove(1, 0);
  }

  softDrop(): boolean {
    if (!this.tryMove(0, 1)) return false;
    this.score += 1;
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (this.state !== "playing" || !this.current) return false;
    const piece = this.current;
    const to = ((piece.rotation + direction + 4) % 4) as Rotation;

    for (const kick of kicksFor(piece.type, piece.rotation, to)) {
      const candidate: Piece = {
        ...piece,
        rotation: to,
        x: piece.x + kick.x,
        // Kick tables use Guideline coordinates, where positive y points up.
        y: piece.y - kick.y,
      };
      if (!this.board.collides(pieceCells(candidate))) {
        this.current = candidate;
        this.lastActionWasRotation = true;
        this.afterMove(0);
        return true;
      }
    }
    return false;
  }

  hardDrop(): void {
    if (this.state !== "playing" || !this.current) return;
    let piece = this.current;
    let distance = 0;
    while (!this.board.collides(pieceCells({ ...piece, y: piece.y + 1 }))) {
      piece = { ...piece, y: piece.y + 1 };
      distance += 1;
    }
    this.current = piece;
    this.score += distance * 2;
    this.lastActionWasRotation = false;
    this.lock();
  }

  holdPiece(): void {
    if (this.state !== "playing" || !this.current || this.holdUsed) return;
    const currentType = this.current.type;
    if (this.hold) {
      const swapped = this.hold;
      this.hold = currentType;
      this.spawn(swapped);
    } else {
      this.hold = currentType;
      this.spawnNext();
    }
    this.holdUsed = true;
  }

  /** Row the current piece would occupy after a hard drop. */
  ghostY(): number {
    if (!this.current) return 0;
    const piece = this.current;
    let y = piece.y;
    while (!this.board.collides(pieceCells({ ...piece, y: y + 1 }))) y += 1;
    return y;
  }

  private tryMove(dx: number, dy: number): boolean {
    if (this.state !== "playing" || !this.current) return false;
    const moved: Piece = { ...this.current, x: this.current.x + dx, y: this.current.y + dy };
    if (this.board.collides(pieceCells(moved))) return false;
    this.current = moved;
    this.lastActionWasRotation = false;
    this.afterMove(dy);
    return true;
  }

  private isGrounded(): boolean {
    if (!this.current) return false;
    return this.board.collides(pieceCells({ ...this.current, y: this.current.y + 1 }));
  }

  /** Keeps lock delay bookkeeping in sync after a successful move or rotation. */
  private afterMove(dy: number): void {
    const grounded = this.isGrounded();
    if (grounded && this.grounded && dy === 0) {
      if (this.lockResets < MAX_LOCK_RESETS) {
        this.lockTimer = 0;
        this.lockResets += 1;
      }
    } else {
      this.lockTimer = 0;
      if (!grounded || dy > 0) this.lockResets = 0;
    }
    this.grounded = grounded;
  }

  private ensureQueue(): void {
    while (this.nextQueue.length < NEXT_QUEUE_SIZE) {
      this.nextQueue.push(this.bag.next());
    }
  }

  private spawnNext(): void {
    this.ensureQueue();
    const type = this.nextQueue.shift() ?? this.bag.next();
    this.ensureQueue();
    this.spawn(type);
    this.holdUsed = false;
  }

  private spawn(type: PieceType): void {
    const piece = spawnPiece(type, COLS, HIDDEN_ROWS);
    this.current = piece;
    this.gravityAccumulator = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.grounded = false;
    this.lastActionWasRotation = false;
    if (this.board.collides(pieceCells(piece))) this.gameOver();
  }

  private lock(): void {
    const piece = this.current;
    if (!piece) return;

    const tspin = detectTSpin(piece, this.lastActionWasRotation, (x, y) =>
      this.board.isBlocked(x, y),
    );
    const cells = pieceCells(piece);
    this.board.lock(cells, piece.type);
    const cleared = this.board.clearLines();
    const lineCount = cleared.length;

    this.combo = lineCount > 0 ? this.combo + 1 : -1;
    this.score += lineClearPoints(lineCount, this.level, tspin, this.backToBack, this.combo);
    if (lineCount > 0) {
      this.backToBack = isDifficultClear(lineCount, tspin);
      this.lines += lineCount;
      this.level = levelForLines(this.lines);
    }

    // Lock out: the piece came to rest entirely above the visible playfield.
    if (cells.every((cell) => cell.y < HIDDEN_ROWS)) {
      this.gameOver();
      return;
    }

    this.spawnNext();
  }

  private gameOver(): void {
    this.state = "gameover";
    this.current = null;
  }
}
