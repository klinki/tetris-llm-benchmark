// Core Tetris logic following the Tetris Guideline.
// No DOM access here, so this file can be unit-tested headlessly in Node.
// Board: 10 columns x 40 rows, of which the bottom 20 rows are visible.
// The 20 hidden rows above them are the Guideline spawn/lock-out buffer.

export const COLS = 10;
export const VISIBLE_ROWS = 20;
export const BUFFER_ROWS = 20;
export const ROWS = VISIBLE_ROWS + BUFFER_ROWS;
export const VISIBLE_TOP = BUFFER_ROWS; // first visible row index

export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Cell = PieceType | null;
export type Grid = Cell[][];

export const PIECE_TYPES: PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

// Spawn-orientation cells inside each piece's bounding box ([x, y] per block).
const BASE_CELLS: Record<PieceType, Array<readonly [number, number]>> = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
  O: [[1, 1], [2, 1], [1, 2], [2, 2]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
};

const BOX_SIZE: Record<PieceType, number> = {
  I: 4, J: 3, L: 3, O: 4, S: 3, T: 3, Z: 3,
};

/** Cells for every rotation state: 0 = spawn, 1 = R (CW), 2 = 180, 3 = L (CCW). */
export const ROTATIONS: Record<PieceType, Array<Array<readonly [number, number]>>> = (() => {
  const out = {} as Record<PieceType, Array<Array<readonly [number, number]>>>;
  for (const type of PIECE_TYPES) {
    const n = BOX_SIZE[type];
    let cells: Array<readonly [number, number]> = BASE_CELLS[type];
    const states: Array<Array<readonly [number, number]>> = [cells];
    for (let r = 1; r < 4; r++) {
      // Rotate 90° clockwise inside the bounding box: (x, y) -> (n-1-y, x)
      cells = type === 'O'
        ? cells
        : cells.map(([x, y]): readonly [number, number] => [n - 1 - y, x]);
      states.push(cells);
    }
    out[type] = states;
  }
  return out;
})();

// Super Rotation System wall-kick offsets.
// Keys are "from>to" rotation transitions; values are [dx, dy] tries in order,
// with dy positive upward (converted to board coordinates when applied).
type KickTable = Record<string, Array<readonly [number, number]>>;

const KICKS_JLSTZ: KickTable = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const KICKS_I: KickTable = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '0>3': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
};

export interface ActivePiece {
  type: PieceType;
  /** Bounding-box origin in board coordinates. */
  x: number;
  y: number;
  /** Rotation state 0..3. */
  rotation: number;
}

export const LOCK_DELAY_MS = 500;
export const MAX_MOVE_RESETS = 15;

/** Guideline gravity: seconds per row at a given level. */
export function gravitySecondsPerRow(level: number): number {
  const l = Math.max(1, Math.min(level, 20));
  return Math.pow(0.8 - (l - 1) * 0.007, l - 1);
}

function emptyBoard(): Grid {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
}

/** Deterministic RNG for tests (mulberry32); pass Math.random in the browser. */
function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class TetrisGame {
  board: Grid = emptyBoard();
  active: ActivePiece | null = null;
  hold: PieceType | null = null;
  canHold = true;
  /** Upcoming pieces, generated with the 7-bag randomizer. */
  queue: PieceType[] = [];

  score = 0;
  lines = 0;
  pieces = 0;
  timeMs = 0;
  gameOver = false;

  private combo = -1;
  private backToBack = false;
  private fallTimerMs = 0;
  private lockTimerMs = 0;
  private moveResets = 0;
  private lastMoveWasRotate = false;
  private lastKickIndex = -1;
  private readonly rng: () => number;

  constructor(seed?: number) {
    this.rng = seed === undefined ? Math.random : seededRng(seed);
    this.reset();
  }

  reset(): void {
    this.board = emptyBoard();
    this.hold = null;
    this.canHold = true;
    this.queue = [];
    this.score = 0;
    this.lines = 0;
    this.pieces = 0;
    this.timeMs = 0;
    this.gameOver = false;
    this.combo = -1;
    this.backToBack = false;
    this.fallTimerMs = 0;
    this.lockTimerMs = 0;
    this.moveResets = 0;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    this.refillQueue();
    this.spawnNext();
  }

  get level(): number {
    return Math.min(20, 1 + Math.floor(this.lines / 10));
  }

  /** Next five pieces for the Next display. */
  get nextQueue(): PieceType[] {
    this.refillQueue();
    return this.queue.slice(0, 5);
  }

  // --- pieces -------------------------------------------------------------

  private refillQueue(): void {
    while (this.queue.length < 14) {
      // 7-bag randomizer: every bag contains each tetromino exactly once.
      const bag = [...PIECE_TYPES];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      this.queue.push(...bag);
    }
  }

  /** Absolute board cells of a piece at a given position/rotation. */
  cellsFor(
    type: PieceType,
    rotation: number,
    x: number,
    y: number,
  ): Array<readonly [number, number]> {
    return ROTATIONS[type][rotation].map(([cx, cy]) => [x + cx, y + cy]);
  }

  collides(type: PieceType, rotation: number, x: number, y: number): boolean {
    for (const [cx, cy] of this.cellsFor(type, rotation, x, y)) {
      if (cx < 0 || cx >= COLS || cy >= ROWS) return true;
      if (cy >= 0 && this.board[cy][cx] !== null) return true;
    }
    return false;
  }

  private spawnPosition(type: PieceType): { x: number; y: number } {
    // Guideline spawn: the lowest blocks sit just above the visible field.
    // 3-wide pieces spawn in columns 4-6, I in 3-6, O in 5-6 (1-indexed).
    const x = 3;
    const y = type === 'O' ? VISIBLE_TOP - 3 : VISIBLE_TOP - 2;
    return { x, y };
  }

  spawnNext(): void {
    this.refillQueue();
    const type = this.queue.shift()!;
    this.refillQueue();
    this.beginPiece(type);
  }

  private beginPiece(type: PieceType): void {
    const { x, y } = this.spawnPosition(type);
    this.active = { type, x, y, rotation: 0 };
    this.fallTimerMs = 0;
    this.lockTimerMs = 0;
    this.moveResets = 0;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = -1;
    // Top-out: the spawn area is blocked.
    if (this.collides(type, 0, x, y)) {
      this.gameOver = true;
      this.active = null;
    }
  }

  holdPiece(): void {
    if (this.gameOver || !this.active || !this.canHold) return;
    const current = this.active.type;
    this.canHold = false;
    if (this.hold === null) {
      this.hold = current;
      this.spawnNext();
    } else {
      const held = this.hold;
      this.hold = current;
      this.beginPiece(held);
    }
  }

  // --- movement -----------------------------------------------------------

  private grounded(): boolean {
    const a = this.active;
    return !!a && this.collides(a.type, a.rotation, a.x, a.y + 1);
  }

  /** A successful move/rotation on the ground restarts the lock delay (capped). */
  private registerGroundReset(): void {
    if (!this.grounded()) return;
    if (this.moveResets < MAX_MOVE_RESETS) {
      this.lockTimerMs = 0;
      this.moveResets++;
    }
  }

  move(dx: number): boolean {
    const a = this.active;
    if (this.gameOver || !a) return false;
    if (this.collides(a.type, a.rotation, a.x + dx, a.y)) return false;
    a.x += dx;
    this.lastMoveWasRotate = false;
    this.registerGroundReset();
    return true;
  }

  /** dir: 1 = clockwise (Up/X), -1 = counter-clockwise (Z/Ctrl). */
  rotate(dir: 1 | -1): boolean {
    const a = this.active;
    if (this.gameOver || !a) return false;
    if (a.type === 'O') return true; // O does not rotate under SRS
    const from = a.rotation;
    const to = (from + dir + 4) % 4;
    const table = (a.type === 'I' ? KICKS_I : KICKS_JLSTZ)[`${from}>${to}`];
    for (let i = 0; i < table.length; i++) {
      const [dx, dyUp] = table[i];
      const nx = a.x + dx;
      const ny = a.y - dyUp; // board y grows downward
      if (!this.collides(a.type, to, nx, ny)) {
        a.x = nx;
        a.y = ny;
        a.rotation = to;
        this.lastMoveWasRotate = true;
        this.lastKickIndex = i;
        this.registerGroundReset();
        return true;
      }
    }
    return false;
  }

  /** Row the active piece would land on (ghost piece). */
  ghostY(): number {
    const a = this.active;
    if (!a) return 0;
    let y = a.y;
    while (!this.collides(a.type, a.rotation, a.x, y + 1)) y++;
    return y;
  }

  hardDrop(): void {
    const a = this.active;
    if (this.gameOver || !a) return;
    const target = this.ghostY();
    this.score += 2 * (target - a.y); // 2 points per dropped cell
    if (target > a.y) this.lastMoveWasRotate = false;
    a.y = target;
    this.lockPiece();
  }

  /** Advance gravity (and lock delay). Call once per frame with elapsed ms. */
  update(dtMs: number, softDrop = false): void {
    if (this.gameOver || !this.active || dtMs <= 0) return;
    this.timeMs += dtMs;

    if (this.grounded()) {
      this.fallTimerMs = 0;
      this.lockTimerMs += dtMs;
      if (this.lockTimerMs >= LOCK_DELAY_MS) this.lockPiece();
      return;
    }

    const gravityMs = gravitySecondsPerRow(this.level) * 1000;
    // Soft drop: 20x gravity, 1 point per cell descended.
    const interval = softDrop ? Math.max(0, gravityMs / 20) : gravityMs;
    this.fallTimerMs += dtMs;
    // Never risk an unbounded loop at very high levels.
    let steps = 0;
    while (this.fallTimerMs >= interval && this.active && !this.grounded() && steps < ROWS) {
      this.fallTimerMs -= interval;
      this.active.y++;
      steps++;
      this.moveResets = 0;
      this.lockTimerMs = 0;
      this.lastMoveWasRotate = false;
      if (softDrop) this.score += 1;
    }
    if (this.active && this.grounded()) this.fallTimerMs = 0;
  }

  // --- locking & scoring --------------------------------------------------

  private isTSpin(a: ActivePiece): 'none' | 'mini' | 'full' {
    if (a.type !== 'T' || !this.lastMoveWasRotate) return 'none';
    const corners: Array<readonly [number, number]> = [
      [a.x, a.y], [a.x + 2, a.y], [a.x, a.y + 2], [a.x + 2, a.y + 2],
    ];
    const filled = corners.map(([cx, cy]) =>
      cx < 0 || cx >= COLS || cy >= ROWS ||
      (cy >= 0 && this.board[cy][cx] !== null));
    if (filled.filter(Boolean).length < 3) return 'none';
    // Corners on the side the T's stem points to decide full vs mini,
    // unless the fifth (offset) kick was used, which always counts as full.
    const frontByRotation: Array<[number, number]> = [
      [0, 1], // pointing up: top corners
      [1, 3], // pointing right: right corners
      [2, 3], // pointing down: bottom corners
      [0, 2], // pointing left: left corners
    ];
    const [c1, c2] = frontByRotation[a.rotation];
    const bothFront = filled[c1] && filled[c2];
    return bothFront || this.lastKickIndex === 4 ? 'full' : 'mini';
  }

  private lockPiece(): void {
    const a = this.active;
    if (!a) return;
    const cells = this.cellsFor(a.type, a.rotation, a.x, a.y);
    const tspin = this.isTSpin(a);

    for (const [cx, cy] of cells) {
      if (cy >= 0) this.board[cy][cx] = a.type;
    }
    this.pieces++;

    // Lock-out: the whole piece locked above the visible field.
    if (cells.every(([, cy]) => cy < VISIBLE_TOP)) {
      this.gameOver = true;
      this.active = null;
      return;
    }

    // Clear full lines.
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (this.board[y].every((c) => c !== null)) {
        this.board.splice(y, 1);
        this.board.unshift(Array<Cell>(COLS).fill(null));
        cleared++;
        y++; // re-check the row shifted into this slot
      }
    }

    this.awardPoints(cleared, tspin);
    this.lines += cleared;

    this.canHold = true;
    this.active = null;
    this.spawnNext();
  }

  private awardPoints(cleared: number, tspin: 'none' | 'mini' | 'full'): void {
    const level = this.level; // level before these new lines are added
    let points = 0;
    let difficult = false;

    if (tspin === 'full') {
      points = [400, 800, 1200, 1600][cleared] * level;
      difficult = cleared > 0;
    } else if (tspin === 'mini') {
      points = [100, 200, 400, 400][cleared] * level;
    } else {
      points = [0, 100, 300, 500, 800][cleared] * level;
      difficult = cleared === 4;
    }

    if (difficult && this.backToBack) points = Math.floor(points * 1.5);
    if (cleared > 0) this.backToBack = difficult;
    points += this.perfectClearBonus(cleared, level);

    if (cleared > 0) {
      this.combo++;
      if (this.combo > 0) points += 50 * this.combo * level;
    } else {
      this.combo = -1;
    }
    this.score += points;
  }

  private perfectClearBonus(cleared: number, level: number): number {
    if (cleared === 0) return 0;
    if (!this.board.every((row) => row.every((c) => c === null))) return 0;
    return [0, 800, 1200, 1800, 2000][cleared] * level;
  }
}
