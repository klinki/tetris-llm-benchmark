export type PieceKind = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Cell = PieceKind | null;
export type Matrix = readonly (readonly number[])[];

export interface Piece {
  kind: PieceKind;
  rotation: number;
  x: number;
  y: number;
}

export type GameEvent =
  | { type: 'lock'; kind: PieceKind }
  | { type: 'clear'; count: number; tspin: boolean; rows: number[] }
  | { type: 'level'; level: number }
  | { type: 'gameover' }
  | { type: 'hold' }
  | { type: 'restart' };

export const COLS = 10;
export const ROWS = 20;
export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;

const SHAPES: Record<PieceKind, Matrix> = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
};

export const KINDS = Object.keys(SHAPES) as PieceKind[];

function rotateMatrix(matrix: Matrix): Matrix {
  const size = matrix.length;
  return matrix.map((_, y) => matrix.map((_, x) => matrix[size - 1 - x]?.[y] ?? 0));
}

export const SHAPES_ROTATIONS = Object.fromEntries(
  KINDS.map((kind) => {
    const rotations: Matrix[] = [SHAPES[kind]];
    for (let i = 1; i < 4; i++) rotations.push(rotateMatrix(rotations[i - 1]!));
    return [kind, rotations];
  }),
) as Record<PieceKind, Matrix[]>;

// SRS wall kicks. Coordinates below use the conventional positive-up Y axis;
// the engine flips Y when applying them to its positive-down board.
type Kick = readonly (readonly [number, number])[];
const JLSTZ_KICKS: Record<string, Kick> = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};
const I_KICKS: Record<string, Kick> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

const GRAVITY_SECONDS = [
  1, 0.793, 0.618, 0.473, 0.355, 0.262, 0.19, 0.134, 0.1, 0.072,
  0.051, 0.036, 0.025, 0.017, 0.012, 0.008,
];

export class TetrisGame {
  board: Cell[][] = [];
  active: Piece | null = null;
  held: PieceKind | null = null;
  queue: PieceKind[] = [];
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;
  paused = false;
  pieces = 0;

  private bag: PieceKind[] = [];
  private random: () => number;
  private onEvent?: (event: GameEvent) => void;
  private canHold = true;
  private dropTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lastRotation = false;

  constructor(random: () => number = Math.random, onEvent?: (event: GameEvent) => void) {
    this.random = random;
    this.onEvent = onEvent;
    this.reset();
  }

  reset(): void {
    this.board = Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
    this.active = null;
    this.held = null;
    this.queue = [];
    this.bag = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.paused = false;
    this.pieces = 0;
    this.canHold = true;
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.fillQueue();
    this.spawn();
    this.onEvent?.({ type: 'restart' });
  }

  togglePause(): void {
    if (!this.gameOver) this.paused = !this.paused;
  }

  get gravity(): number {
    return GRAVITY_SECONDS[Math.min(this.level - 1, GRAVITY_SECONDS.length - 1)]!;
  }

  private fillQueue(): void {
    while (this.queue.length < 5) {
      if (this.bag.length === 0) {
        this.bag = [...KINDS];
        // Deterministic Fisher-Yates when a random source is supplied.
        for (let i = this.bag.length - 1; i > 0; i--) {
          const j = Math.floor(this.random() * (i + 1));
          [this.bag[i], this.bag[j]] = [this.bag[j]!, this.bag[i]!];
        }
      }
      this.queue.push(this.bag.pop()!);
    }
  }

  private spawn(): void {
    const kind = this.queue.shift()!;
    this.fillQueue();
    this.active = {
      kind,
      rotation: 0,
      x: kind === 'O' ? 4 : 3,
      y: -1,
    };
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastRotation = false;
    if (this.collides(this.active)) {
      this.gameOver = true;
      this.active = null;
      this.onEvent?.({ type: 'gameover' });
    }
  }

  collides(piece: Piece): boolean {
    const shape = SHAPES_ROTATIONS[piece.kind][piece.rotation]!;
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y]!.length; x++) {
        if (!shape[y]![x]) continue;
        const bx = piece.x + x;
        const by = piece.y + y;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && this.board[by]![bx]) return true;
      }
    }
    return false;
  }

  move(dx: number, dy: number): boolean {
    if (!this.canPlay() || !this.active) return false;
    const moved = { ...this.active, x: this.active.x + dx, y: this.active.y + dy };
    if (this.collides(moved)) return false;
    this.active = moved;
    this.lastRotation = false;
    this.dropTimer = 0;
    if (this.collides({ ...moved, y: moved.y + 1 })) this.resetLockDelay();
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (!this.canPlay() || !this.active) return false;
    const from = this.active.rotation;
    const to = (from + direction + 4) % 4;
    const kicks: Kick = this.active.kind === 'O'
      ? [[0, 0]]
      : (this.active.kind === 'I' ? I_KICKS : JLSTZ_KICKS)[`${from}>${to}`]!;
    for (const [dx, dy] of kicks) {
      const rotated = { ...this.active, rotation: to, x: this.active.x + dx, y: this.active.y - dy };
      if (!this.collides(rotated)) {
        this.active = rotated;
        this.lastRotation = true;
        this.dropTimer = 0;
        if (this.collides({ ...rotated, y: rotated.y + 1 })) this.resetLockDelay();
        return true;
      }
    }
    return false;
  }

  private resetLockDelay(): void {
    if (this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  hold(): void {
    if (!this.canPlay() || !this.active || !this.canHold) return;
    const current = this.active.kind;
    this.active = null;
    if (this.held) {
      const next = this.held;
      this.held = current;
      this.active = { kind: next, rotation: 0, x: next === 'O' ? 4 : 3, y: -1 };
      this.dropTimer = 0;
      this.lockTimer = 0;
      this.lockResets = 0;
      if (this.collides(this.active)) {
        this.gameOver = true;
        this.active = null;
        this.onEvent?.({ type: 'gameover' });
      }
    } else {
      this.held = current;
      this.spawn();
    }
    this.canHold = false;
    this.onEvent?.({ type: 'hold' });
  }

  hardDrop(): void {
    if (!this.canPlay() || !this.active) return;
    let distance = 0;
    while (!this.collides({ ...this.active, y: this.active.y + 1 })) {
      this.active.y++;
      distance++;
    }
    this.score += distance * 2;
    this.lockPiece();
  }

  update(deltaMs: number): void {
    if (!this.canPlay() || !this.active) return;
    const piece = this.active;
    const delta = Math.min(Math.max(deltaMs, 0), 1000);
    this.dropTimer += delta;

    if (this.collides({ ...piece, y: piece.y + 1 })) {
      this.lockTimer += delta;
      if (this.lockTimer >= LOCK_DELAY) this.lockPiece();
      return;
    }

    this.lockTimer = 0;
    let interval = this.gravity * 1000;
    while (interval > 0 && this.dropTimer >= interval) {
      this.dropTimer -= interval;
      const next = { ...piece, y: piece.y + 1 };
      if (this.collides(next)) {
        this.lockTimer = this.dropTimer;
        break;
      }
      this.active = next;
      this.lastRotation = false;
      interval = this.gravity * 1000;
    }
  }

  softDrop(): boolean {
    if (!this.canPlay() || !this.active) return false;
    const next = { ...this.active, y: this.active.y + 1 };
    if (this.collides(next)) return false;
    this.active = next;
    this.score++;
    this.dropTimer = 0;
    return true;
  }

  private isTSpin(): boolean {
    if (!this.active || !this.lastRotation || this.active.kind !== 'T') return false;
    const cx = this.active.x + 1;
    const cy = this.active.y + 1;
    let cornerCount = 0;
    const offsets: readonly (readonly [number, number])[] = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (const [dx, dy] of offsets) {
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && this.board[y]![x])) cornerCount++;
    }
    return cornerCount >= 3;
  }

  private lockPiece(): void {
    if (!this.active) return;
    const piece = this.active;
    const shape = SHAPES_ROTATIONS[piece.kind][piece.rotation]!;
    let visible = false;
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y]!.length; x++) {
        if (!shape[y]![x]) continue;
        const by = piece.y + y;
        if (by < 0) continue;
        visible = true;
        this.board[by]![piece.x + x] = piece.kind;
      }
    }
    this.onEvent?.({ type: 'lock', kind: piece.kind });
    this.pieces++;
    if (!visible) {
      this.active = null;
      this.gameOver = true;
      this.onEvent?.({ type: 'gameover' });
      return;
    }

    const fullRows: number[] = [];
    this.board.forEach((row, y) => {
      if (row.every((cell) => cell !== null)) fullRows.push(y);
    });
    const tspin = this.isTSpin();
    if (fullRows.length > 0) {
      this.board = this.board.filter((_, y) => !fullRows.includes(y));
      while (this.board.length < ROWS) this.board.unshift(Array<Cell>(COLS).fill(null));
      this.combo++;
      const difficult = tspin || fullRows.length === 4;
      const b2b = difficult && this.backToBack;
      const base = tspin ? [400, 800, 1200, 1600][fullRows.length - 1]! : [0, 100, 300, 500, 800][fullRows.length]!;
      this.score += base * this.level * (b2b ? 1.5 : 1) + Math.max(0, this.combo) * 50 * this.level;
      this.backToBack = difficult;
      this.lines += fullRows.length;
      const newLevel = Math.floor(this.lines / 10) + 1;
      if (newLevel > this.level) {
        this.level = newLevel;
        this.onEvent?.({ type: 'level', level: newLevel });
      }
      this.onEvent?.({ type: 'clear', count: fullRows.length, tspin, rows: fullRows });
    } else {
      this.combo = -1;
      if (!tspin) this.backToBack = false;
    }
    this.canHold = true;
    this.spawn();
  }

  ghostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (!this.collides({ ...this.active, y: y + 1 })) y++;
    return y;
  }

  private canPlay(): boolean {
    return !this.gameOver && !this.paused && this.active !== null;
  }
}
