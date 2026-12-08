import { SevenBag, type RandomSource } from './bag.js';
import { Board } from './board.js';
import { getKicks, getRotationCells, SPAWN_X, type PieceType, type Point } from './pieces.js';
import { gravityIntervalMs, scoreLineClear, type TSpinKind } from './scoring.js';

export interface ActivePiece {
  type: PieceType;
  rotation: number;
  x: number;
  y: number;
}

export type GameStatus = 'playing' | 'gameover';

export interface GameOptions {
  readonly random?: RandomSource;
}

const LOCK_DELAY_MS = 500;
const MAX_LOCK_RESETS = 15;
const NEXT_QUEUE_SIZE = 5;
const SOFT_DROP_FACTOR = 20;

/** Pure game logic - no DOM access, so it can run headless in tests. */
export class Game {
  readonly board = new Board();
  readonly nextQueue: PieceType[] = [];
  active: ActivePiece | null = null;
  holdType: PieceType | null = null;
  canHold = true;
  status: GameStatus = 'playing';
  score = 0;
  level = 1;
  lines = 0;
  combo = -1;
  backToBack = false;
  softDropping = false;

  private readonly bag: SevenBag;
  private dropTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lastMoveWasRotation = false;

  constructor(options: GameOptions = {}) {
    this.bag = new SevenBag(options.random);
    this.reset();
  }

  reset(): void {
    this.board.reset();
    this.bag.reset();
    this.nextQueue.length = 0;
    this.active = null;
    this.holdType = null;
    this.canHold = true;
    this.status = 'playing';
    this.score = 0;
    this.level = 1;
    this.lines = 0;
    this.combo = -1;
    this.backToBack = false;
    this.softDropping = false;
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastMoveWasRotation = false;
    this.fillQueue();
    this.spawnNext();
  }

  moveLeft(): boolean {
    return this.shift(-1, 0);
  }

  moveRight(): boolean {
    return this.shift(1, 0);
  }

  rotate(direction: 1 | -1): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    const piece = this.active;
    const from = piece.rotation;
    const to = (from + direction + 4) % 4;
    const cells = getRotationCells(piece.type, to);

    for (const kick of getKicks(piece.type, from, to)) {
      if (this.board.canPlace(cells, piece.x + kick.x, piece.y + kick.y)) {
        piece.rotation = to;
        piece.x += kick.x;
        piece.y += kick.y;
        this.lastMoveWasRotation = true;
        this.onPieceMoved();
        return true;
      }
    }
    return false;
  }

  hold(): void {
    if (this.status !== 'playing' || !this.active || !this.canHold) return;
    const current = this.active.type;
    const held = this.holdType;
    this.holdType = current;
    this.canHold = false;
    if (held) this.spawn(held);
    else this.spawnNext();
  }

  hardDrop(): void {
    if (this.status !== 'playing' || !this.active) return;
    let distance = 0;
    while (this.canPlaceAt({ ...this.active, y: this.active.y + 1 })) {
      this.active.y++;
      distance++;
    }
    this.score += distance * 2;
    this.lastMoveWasRotation = false;
    this.lockPiece();
  }

  setSoftDrop(active: boolean): void {
    this.softDropping = active;
  }

  update(deltaMs: number): void {
    if (this.status !== 'playing' || !this.active) return;

    const interval = this.softDropping
      ? Math.max(10, gravityIntervalMs(this.level) / SOFT_DROP_FACTOR)
      : gravityIntervalMs(this.level);

    this.dropTimer += deltaMs;
    while (this.dropTimer >= interval) {
      this.dropTimer -= interval;
      if (!this.canPlaceAt({ ...this.active, y: this.active.y + 1 })) break;
      this.active.y++;
      this.lastMoveWasRotation = false;
      if (this.softDropping) this.score++;
    }

    if (this.isGrounded()) {
      this.lockTimer += deltaMs;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lockPiece();
    } else {
      this.lockTimer = 0;
      this.lockResets = 0;
    }
  }

  private shift(dx: number, dy: number): boolean {
    if (this.status !== 'playing' || !this.active) return false;
    const piece = this.active;
    const cells = getRotationCells(piece.type, piece.rotation);
    if (!this.board.canPlace(cells, piece.x + dx, piece.y + dy)) return false;
    piece.x += dx;
    piece.y += dy;
    this.lastMoveWasRotation = false;
    this.onPieceMoved();
    return true;
  }

  private canPlaceAt(piece: ActivePiece): boolean {
    return this.board.canPlace(getRotationCells(piece.type, piece.rotation), piece.x, piece.y);
  }

  private isGrounded(): boolean {
    if (!this.active) return false;
    return !this.canPlaceAt({ ...this.active, y: this.active.y + 1 });
  }

  private onPieceMoved(): void {
    if (this.isGrounded() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  private fillQueue(): void {
    while (this.nextQueue.length < NEXT_QUEUE_SIZE) {
      this.nextQueue.push(this.bag.next());
    }
  }

  private spawnNext(): void {
    this.fillQueue();
    const type = this.nextQueue.shift();
    if (!type) return;
    this.fillQueue();
    this.spawn(type);
  }

  private spawn(type: PieceType): void {
    this.fillQueue();
    this.active = { type, rotation: 0, x: SPAWN_X[type], y: 0 };
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastMoveWasRotation = false;
    if (!this.canPlaceAt(this.active)) {
      this.status = 'gameover';
    }
  }

  private lockPiece(): void {
    const piece = this.active;
    if (!piece) return;

    const cells = getRotationCells(piece.type, piece.rotation);
    this.board.lock(cells, piece.x, piece.y, piece.type);

    const tSpin = this.detectTSpin(piece);

    // Lock out: the whole piece came to rest above the visible field.
    if (cells.every((cell) => piece.y + cell.y < this.board.hiddenRows)) {
      this.status = 'gameover';
      this.active = null;
      return;
    }

    const cleared = this.board.clearLines();
    if (cleared > 0) {
      this.combo++;
      const result = scoreLineClear({
        lines: cleared,
        level: this.level,
        tSpin,
        combo: this.combo,
        backToBack: this.backToBack,
        perfectClear: this.board.isEmpty(),
      });
      this.score += result.points;
      this.backToBack = result.backToBack;
      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;
    } else {
      this.combo = -1;
      if (tSpin !== 'none') {
        const result = scoreLineClear({
          lines: 0,
          level: this.level,
          tSpin,
          combo: -1,
          backToBack: this.backToBack,
          perfectClear: false,
        });
        this.score += result.points;
        this.backToBack = result.backToBack;
      }
    }

    this.canHold = true;
    this.spawnNext();
  }

  private detectTSpin(piece: ActivePiece): TSpinKind {
    if (piece.type !== 'T' || !this.lastMoveWasRotation) return 'none';

    // Corners of the T's 3x3 bounding box, in order: TL, TR, BL, BR.
    const corners: readonly Point[] = [
      { x: piece.x, y: piece.y },
      { x: piece.x + 2, y: piece.y },
      { x: piece.x, y: piece.y + 2 },
      { x: piece.x + 2, y: piece.y + 2 },
    ];
    const filled = corners.map((corner) => this.board.isBlocked(corner.x, corner.y));
    if (filled.filter(Boolean).length < 3) return 'none';

    // Corners on the side the T points at: up, right, down, left.
    const front: Readonly<Record<number, readonly [number, number]>> = {
      0: [0, 1],
      1: [1, 3],
      2: [2, 3],
      3: [0, 2],
    };
    const [a, b] = front[piece.rotation];
    return filled[a] && filled[b] ? 'full' : 'mini';
  }
}
