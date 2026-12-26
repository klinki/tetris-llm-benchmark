export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export type Rotation = 0 | 1 | 2 | 3;

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export interface Cell {
  x: number;
  y: number;
  type: PieceType;
}

export const WIDTH = 10;
export const VISIBLE_HEIGHT = 20;
export const BUFFER_ROWS = 4;
export const HEIGHT = VISIBLE_HEIGHT + BUFFER_ROWS;
export const LOCK_DELAY_MS = 500;
export const MAX_MOVE_RESETS = 15;

export const COLORS: Record<PieceType, string> = {
  I: "#00c8e0",
  O: "#f0d000",
  T: "#b040d0",
  S: "#40d040",
  Z: "#e03030",
  J: "#3060e0",
  L: "#f08000",
};

export const PIECE_TYPES: PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

// Spawn-orientation matrices (SRS bounding boxes: 4x4 for I, 2x2 for O, 3x3 otherwise).
const SPAWN_MATRICES: Record<PieceType, string[]> = {
  I: ["....", "XXXX", "....", "...."],
  O: ["XX", "XX"],
  T: [".X.", "XXX", "..."],
  S: [".XX", "XX.", "..."],
  Z: ["XX.", ".XX", "..."],
  J: ["X..", "XXX", "..."],
  L: ["..X", "XXX", "..."],
};

function rotateMatrixCW(m: string[]): string[] {
  const n = m.length;
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    let row = "";
    for (let j = 0; j < n; j++) row += m[n - 1 - j][i];
    out.push(row);
  }
  return out;
}

// ROTATIONS[type][rotation 0..3], 0 = spawn, 1 = CW, 2 = 180, 3 = CCW.
export const ROTATIONS: Record<PieceType, string[][]> = (() => {
  const result = {} as Record<PieceType, string[][]>;
  for (const t of PIECE_TYPES) {
    const states = [SPAWN_MATRICES[t]];
    for (let r = 1; r < 4; r++) states.push(rotateMatrixCW(states[r - 1]));
    result[t] = states;
  }
  return result;
})();

// SRS wall-kick offsets in SRS coordinates (y positive up); converted on use.
// Key: `${from}->${to}`.
const KICKS_JLSTZ: Record<string, [number, number][]> = {
  "0->1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "1->0": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "1->2": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "2->1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "2->3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "3->2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "3->0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "0->3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};
const KICKS_I: Record<string, [number, number][]> = {
  "0->1": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  "1->0": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  "1->2": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  "2->1": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  "2->3": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  "3->2": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  "3->0": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  "0->3": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
};

export function kicksFor(type: PieceType, from: Rotation, to: Rotation): [number, number][] {
  if (type === "O") return [[0, 0]];
  const table = type === "I" ? KICKS_I : KICKS_JLSTZ;
  return table[`${from}->${to}`] ?? [[0, 0]];
}

/** Guideline gravity: seconds per row = (0.8 - (level-1)*0.007)^(level-1). */
export function gravityIntervalMs(level: number): number {
  const seconds = Math.pow(0.8 - (level - 1) * 0.007, level - 1);
  return Math.max(16.7, seconds * 1000);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled bag containing each tetromino exactly once (7-bag randomizer). */
export function createBag(rng: () => number = Math.random): PieceType[] {
  const bag = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function cellsOf(piece: ActivePiece): Cell[] {
  const matrix = ROTATIONS[piece.type][piece.rotation];
  const cells: Cell[] = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === "X") cells.push({ x: piece.x + c, y: piece.y + r, type: piece.type });
    }
  }
  return cells;
}

export interface GameOptions {
  seed?: number;
  rng?: () => number;
}

export class TetrisGame {
  board: (PieceType | null)[][];
  active: ActivePiece | null = null;
  hold: PieceType | null = null;
  canHold = true;
  queue: PieceType[] = [];
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;
  softDrop = false;
  lockTimer = 0;
  moveResets = 0;
  lastWasRotate = false;
  lastLockLines = 0;
  lastLockTSpin = false;
  private rng: () => number;
  private gravityAcc = 0;

  constructor(options: GameOptions = {}) {
    this.rng = options.rng ?? mulberry32(options.seed ?? (Date.now() & 0xffffffff));
    this.board = TetrisGame.emptyBoard();
    this.reset();
  }

  static emptyBoard(): (PieceType | null)[][] {
    return Array.from({ length: HEIGHT }, () => Array<PieceType | null>(WIDTH).fill(null));
  }

  reset(): void {
    this.board = TetrisGame.emptyBoard();
    this.hold = null;
    this.canHold = true;
    this.queue = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.softDrop = false;
    this.lockTimer = 0;
    this.moveResets = 0;
    this.lastWasRotate = false;
    this.gravityAcc = 0;
    this.fillQueue();
    this.spawnNext();
  }

  /** Next pieces to preview (first 5 of the queue). */
  get nextQueue(): PieceType[] {
    return this.queue.slice(0, 5);
  }

  private fillQueue(): void {
    while (this.queue.length < 14) this.queue.push(...createBag(this.rng));
  }

  private collidesAt(type: PieceType, rotation: Rotation, x: number, y: number): boolean {
    for (const cell of cellsOf({ type, rotation, x, y })) {
      if (cell.x < 0 || cell.x >= WIDTH || cell.y >= HEIGHT) return true;
      if (cell.y >= 0 && this.board[cell.y][cell.x] !== null) return true;
    }
    return false;
  }

  collides(piece: ActivePiece = this.active!): boolean {
    return this.collidesAt(piece.type, piece.rotation, piece.x, piece.y);
  }

  /** Spawn the head of the queue; tops out (game over) if the spawn is blocked. */
  spawnNext(): void {
    if (this.queue.length === 0) this.fillQueue();
    const type = this.queue.shift()!;
    this.fillQueue();
    this.spawnType(type);
  }

  spawnType(type: PieceType): void {
    const piece: ActivePiece = {
      type,
      rotation: 0,
      x: type === "O" ? 4 : 3,
      y: BUFFER_ROWS - 2,
    };
    this.active = piece;
    this.lockTimer = 0;
    this.moveResets = 0;
    this.lastWasRotate = false;
    this.gravityAcc = 0;
    if (this.collides(piece)) this.gameOver = true; // blocked spawn -> top-out
  }

  isGrounded(): boolean {
    if (!this.active) return false;
    const p = this.active;
    return this.collidesAt(p.type, p.rotation, p.x, p.y + 1);
  }

  ghostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (!this.collidesAt(this.active.type, this.active.rotation, this.active.x, y + 1)) y++;
    return y;
  }

  ghostPiece(): ActivePiece | null {
    if (!this.active) return null;
    return { ...this.active, y: this.ghostY() };
  }

  private onSuccessfulShift(): void {
    this.lastWasRotate = false;
    if (this.isGrounded() && this.moveResets < MAX_MOVE_RESETS) {
      this.moveResets++;
      this.lockTimer = 0;
    }
  }

  move(dx: number): boolean {
    if (this.gameOver || !this.active) return false;
    const p = this.active;
    if (this.collidesAt(p.type, p.rotation, p.x + dx, p.y)) return false;
    p.x += dx;
    this.onSuccessfulShift();
    return true;
  }

  moveLeft(): boolean { return this.move(-1); }
  moveRight(): boolean { return this.move(1); }

  /** dir: 1 = clockwise, -1 = counter-clockwise. Uses SRS wall kicks. */
  rotate(dir: 1 | -1): boolean {
    if (this.gameOver || !this.active) return false;
    const p = this.active;
    const from = p.rotation;
    const to = (((from + dir) % 4) + 4) % 4 as Rotation;
    // O piece: rotation is a no-op visually, but register for lock-delay reset parity.
    for (const [dx, dySrs] of kicksFor(p.type, from, to)) {
      const nx = p.x + dx;
      const ny = p.y - dySrs; // SRS y is positive-up, board y is positive-down
      if (!this.collidesAt(p.type, to, nx, ny)) {
        p.rotation = to; p.x = nx; p.y = ny;
        this.lastWasRotate = true;
        if (this.isGrounded() && this.moveResets < MAX_MOVE_RESETS) {
          this.moveResets++;
          this.lockTimer = 0;
        }
        return true;
      }
    }
    return false;
  }

  rotateCW(): boolean { return this.rotate(1); }
  rotateCCW(): boolean { return this.rotate(-1); }

  setSoftDrop(on: boolean): void { this.softDrop = on; }

  hardDrop(): number {
    if (this.gameOver || !this.active) return 0;
    const target = this.ghostY();
    const distance = target - this.active.y;
    this.active.y = target;
    this.score += distance * 2;
    this.lastWasRotate = false;
    this.lockPiece();
    return distance;
  }

  holdPiece(): boolean {
    if (this.gameOver || !this.active || !this.canHold) return false;
    const current = this.active.type;
    this.canHold = false;
    if (this.hold === null) {
      this.hold = current;
      this.spawnNext();
    } else {
      const held = this.hold;
      this.hold = current;
      this.spawnType(held);
    }
    return true;
  }

  /** Alias matching the key name. */
  holdCurrent(): boolean { return this.holdPiece(); }

  private isTSpin(piece: ActivePiece): boolean {
    if (piece.type !== "T" || !this.lastWasRotate) return false;
    // The T's 3x3 bounding box sits at (x, y); count occupied corners.
    const corners: [number, number][] = [[0, 0], [2, 0], [0, 2], [2, 2]];
    let filled = 0;
    for (const [cx, cy] of corners) {
      const x = piece.x + cx, y = piece.y + cy;
      if (x < 0 || x >= WIDTH || y >= HEIGHT || (y >= 0 && this.board[y][x] !== null)) filled++;
      else if (y < 0) filled++;
    }
    return filled >= 3;
  }

  lockPiece(): void {
    if (!this.active) return;
    const piece = this.active;
    const cells = cellsOf(piece);
    const tspin = this.isTSpin(piece);

    let allAboveVisible = true;
    for (const cell of cells) {
      if (cell.y >= 0) this.board[cell.y][cell.x] = cell.type;
      if (cell.y >= BUFFER_ROWS) allAboveVisible = false;
    }
    this.active = null;

    // Clear full lines.
    const kept = this.board.filter((row) => row.some((v) => v === null));
    const cleared = HEIGHT - kept.length;
    for (let i = 0; i < cleared; i++) kept.unshift(Array<PieceType | null>(WIDTH).fill(null));
    this.board = kept;
    this.lastLockLines = cleared;
    this.lastLockTSpin = tspin;

    // Guideline scoring, using the level in effect for this lock.
    const level = this.level;
    let base = 0;
    if (tspin) base = [400, 800, 1200, 1600][cleared];
    else base = [0, 100, 300, 500, 800][cleared];
    const difficult = cleared === 4 || (tspin && cleared > 0);
    if (difficult && this.backToBack) base = Math.floor(base * 1.5);
    this.score += base * level;

    if (cleared > 0) {
      if (difficult) this.backToBack = true;
      else this.backToBack = false;
      this.combo++;
      if (this.combo > 0) this.score += 50 * this.combo * level;
    } else {
      this.combo = -1;
      // A non-clearing lock does not break a Tetris/T-spin back-to-back chain,
      // but a T-spin (even with no lines) counts as difficult and earns it.
      if (tspin) this.backToBack = true;
    }

    this.lines += cleared;
    this.level = Math.floor(this.lines / 10) + 1;

    this.canHold = true;
    this.lockTimer = 0;
    this.moveResets = 0;
    this.lastWasRotate = false;

    if (allAboveVisible && cells.length > 0) {
      this.gameOver = true; // lock out: piece locked entirely above the visible field
      return;
    }
    this.spawnNext();
  }

  /**
   * Advance gravity, soft drop and lock delay by dtMs milliseconds.
   * Soft drop runs at 20 cells per gravity interval and awards 1 point per cell.
   */
  update(dtMs: number): void {
    if (this.gameOver || !this.active || dtMs <= 0) return;
    let remaining = dtMs;
    let guard = 0;
    while (remaining > 0 && this.active && !this.gameOver && guard++ < 10000) {
      if (this.isGrounded()) {
        const use = Math.min(remaining, LOCK_DELAY_MS - this.lockTimer);
        this.lockTimer += use;
        remaining -= use;
        this.gravityAcc = 0;
        if (this.lockTimer >= LOCK_DELAY_MS) {
          this.lockPiece();
          return;
        }
      } else {
        const baseInterval = gravityIntervalMs(this.level);
        const interval = this.softDrop ? Math.max(8, baseInterval / 20) : baseInterval;
        const need = interval - this.gravityAcc;
        if (remaining < need) {
          this.gravityAcc += remaining;
          remaining = 0;
        } else {
          remaining -= need;
          this.gravityAcc = 0;
          const p = this.active;
          if (!this.collidesAt(p.type, p.rotation, p.x, p.y + 1)) {
            p.y++;
            this.moveResets = 0;
            this.lockTimer = 0;
            this.lastWasRotate = false;
            if (this.softDrop) this.score += 1;
          }
        }
      }
    }
  }

  /** One gravity step (moves down one cell, or locks if grounded). Test/debug helper. */
  tick(): void {
    if (!this.active || this.gameOver) return;
    if (this.isGrounded()) this.lockPiece();
    else { this.active.y++; this.moveResets = 0; this.lockTimer = 0; }
  }
}
