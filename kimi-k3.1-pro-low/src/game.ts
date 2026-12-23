export const BOARD_WIDTH = 10;
export const VISIBLE_ROWS = 20;
export const HIDDEN_ROWS = 2;
export const BOARD_HEIGHT = VISIBLE_ROWS + HIDDEN_ROWS;
export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;

export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Cell = PieceType | null;
export type Rotation = 0 | 1 | 2 | 3;

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export interface Point {
  x: number;
  y: number;
}

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
export const PIECE_COLORS: Readonly<Record<PieceType, string>> = {
  I: '#35d6e8',
  J: '#5578f2',
  L: '#ff9f43',
  O: '#f5d547',
  S: '#52d692',
  T: '#a875f5',
  Z: '#f15d78',
};

const BASE_CELLS: Readonly<Record<PieceType, readonly Point[]>> = {
  I: [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }],
  J: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  L: [{ x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  O: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  S: [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  T: [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  Z: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
};

// SRS tables use positive Y upwards. They are converted to canvas coordinates here.
const JLSTZ_KICKS: Readonly<Record<string, readonly Point[]>> = {
  '01': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  '10': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
  '12': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
  '21': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  '23': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  '32': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  '30': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  '03': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
};

const I_KICKS: Readonly<Record<string, readonly Point[]>> = {
  '01': [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 1 }, { x: 1, y: -2 }],
  '10': [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: -1 }, { x: -1, y: 2 }],
  '12': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: -2 }, { x: 2, y: 1 }],
  '21': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 2 }, { x: -2, y: -1 }],
  '23': [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: -1 }, { x: -1, y: 2 }],
  '32': [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 1 }, { x: 1, y: -2 }],
  '30': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 2 }, { x: -2, y: -1 }],
  '03': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: -2 }, { x: 2, y: 1 }],
};

function rotateCells(cells: readonly Point[], size: number): Point[] {
  return cells.map(({ x, y }) => ({ x: size - 1 - y, y: x }));
}

const SHAPES = Object.fromEntries(PIECE_TYPES.map((type) => {
  const base = BASE_CELLS[type];
  const size = type === 'I' ? 4 : type === 'O' ? 2 : 3;
  const rotations: Point[][] = [base.map((point) => ({ ...point }))];
  for (let index = 1; index < 4; index += 1) {
    rotations.push(type === 'O' ? rotations[0]!.map((point) => ({ ...point })) : rotateCells(rotations[index - 1]!, size));
  }
  return [type, rotations];
})) as Record<PieceType, Point[][]>;

export function shapeCells(type: PieceType, rotation: Rotation = 0): readonly Point[] {
  return SHAPES[type][rotation]!;
}

export class Tetris {
  board: Cell[][] = [];
  active: ActivePiece = { type: 'T', rotation: 0, x: 3, y: 0 };
  held: PieceType | null = null;
  canHold = true;
  queue: PieceType[] = [];
  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;
  softDropping = false;

  private bag: PieceType[] = [];
  private gravityElapsed = 0;
  private lockElapsed = 0;
  private lockResets = 0;
  private lastMoveWasRotation = false;
  private lastKickIndex = 0;
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.restart();
  }

  restart(): void {
    this.board = Array.from({ length: BOARD_HEIGHT }, () => Array<Cell>(BOARD_WIDTH).fill(null));
    this.held = null;
    this.canHold = true;
    this.queue = [];
    this.bag = [];
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.softDropping = false;
    this.fillQueue();
    this.spawn();
  }

  get gravityInterval(): number {
    return 1000 * Math.pow(0.8 - (this.level - 1) * 0.007, this.level - 1);
  }

  get ghostY(): number {
    let y = this.active.y;
    while (!this.collides({ ...this.active, y: y + 1 })) y += 1;
    return y;
  }

  cells(piece: ActivePiece = this.active): Point[] {
    return shapeCells(piece.type, piece.rotation).map(({ x, y }) => ({ x: piece.x + x, y: piece.y + y }));
  }

  collides(piece: ActivePiece): boolean {
    return this.cells(piece).some(({ x, y }) =>
      x < 0 || x >= BOARD_WIDTH || y < 0 || y >= BOARD_HEIGHT || this.board[y]![x] !== null,
    );
  }

  move(horizontal: number): boolean {
    if (this.gameOver) return false;
    const moved = { ...this.active, x: this.active.x + horizontal };
    if (this.collides(moved)) return false;
    const wasGrounded = this.isGrounded();
    this.active = moved;
    this.lastMoveWasRotation = false;
    this.onSuccessfulMove(wasGrounded);
    return true;
  }

  rotate(direction: 1 | -1): boolean {
    if (this.gameOver || this.active.type === 'O') return false;
    const from = this.active.rotation;
    const to = ((from + direction + 4) % 4) as Rotation;
    const table = this.active.type === 'I' ? I_KICKS : JLSTZ_KICKS;
    const kicks = table[`${from}${to}`] ?? [{ x: 0, y: 0 }];
    const wasGrounded = this.isGrounded();

    for (let index = 0; index < kicks.length; index += 1) {
      const kick = kicks[index]!;
      const rotated = { ...this.active, rotation: to, x: this.active.x + kick.x, y: this.active.y + kick.y };
      if (!this.collides(rotated)) {
        this.active = rotated;
        this.lastMoveWasRotation = true;
        this.lastKickIndex = index;
        this.onSuccessfulMove(wasGrounded);
        return true;
      }
    }
    return false;
  }

  stepDown(manual = false): boolean {
    if (this.gameOver) return false;
    const moved = { ...this.active, y: this.active.y + 1 };
    if (this.collides(moved)) return false;
    this.active = moved;
    this.lastMoveWasRotation = false;
    this.lockElapsed = 0;
    this.gravityElapsed = 0;
    if (manual) this.score += 1;
    return true;
  }

  hardDrop(): void {
    if (this.gameOver) return;
    const destination = this.ghostY;
    this.score += (destination - this.active.y) * 2;
    this.active.y = destination;
    this.lockPiece();
  }

  hold(): void {
    if (this.gameOver || !this.canHold) return;
    const current = this.active.type;
    if (this.held === null) {
      this.held = current;
      this.spawn();
    } else {
      const next = this.held;
      this.held = current;
      this.spawn(next);
    }
    this.canHold = false;
  }

  update(milliseconds: number): void {
    if (this.gameOver || milliseconds <= 0) return;
    let remaining = Math.min(milliseconds, 1000);
    const interval = this.softDropping ? Math.min(50, this.gravityInterval / 20) : this.gravityInterval;

    while (remaining > 0 && !this.gameOver) {
      const wasGrounded = this.isGrounded();
      const untilGravity = Math.max(1, interval - this.gravityElapsed);
      const untilLock = wasGrounded ? Math.max(1, LOCK_DELAY - this.lockElapsed) : Number.POSITIVE_INFINITY;
      const slice = Math.min(remaining, untilGravity, untilLock);
      remaining -= slice;
      this.gravityElapsed += slice;
      if (wasGrounded) this.lockElapsed += slice;

      if (wasGrounded && this.lockElapsed >= LOCK_DELAY) {
        this.lockPiece();
        break;
      }
      if (this.gravityElapsed + 0.0001 >= interval) {
        this.gravityElapsed %= interval;
        this.stepDown(this.softDropping);
      }
    }
  }

  private spawn(forcedType?: PieceType): void {
    this.fillQueue();
    const type = forcedType ?? this.queue.shift()!;
    this.fillQueue();
    this.active = { type, rotation: 0, x: type === 'O' ? 4 : 3, y: 0 };
    this.gravityElapsed = 0;
    this.lockElapsed = 0;
    this.lockResets = 0;
    this.lastMoveWasRotation = false;
    this.lastKickIndex = 0;
    if (this.collides(this.active)) this.gameOver = true;
  }

  private fillQueue(): void {
    while (this.queue.length < 6) {
      if (this.bag.length === 0) {
        this.bag = [...PIECE_TYPES];
        for (let index = this.bag.length - 1; index > 0; index -= 1) {
          const other = Math.floor(this.random() * (index + 1));
          [this.bag[index], this.bag[other]] = [this.bag[other]!, this.bag[index]!];
        }
      }
      this.queue.push(this.bag.pop()!);
    }
  }

  private isGrounded(): boolean {
    return this.collides({ ...this.active, y: this.active.y + 1 });
  }

  private onSuccessfulMove(wasGrounded: boolean): void {
    if (!this.isGrounded()) {
      this.lockElapsed = 0;
    } else if (wasGrounded && this.lockResets < MAX_LOCK_RESETS) {
      this.lockElapsed = 0;
      this.lockResets += 1;
    }
  }

  private lockPiece(): void {
    const lockedCells = this.cells();
    for (const { x, y } of lockedCells) this.board[y]![x] = this.active.type;
    const spin = this.tSpinKind();
    const cleared = this.clearLines();
    this.applyScore(cleared, spin);
    if (lockedCells.every(({ y }) => y < HIDDEN_ROWS)) {
      this.gameOver = true;
      return;
    }
    this.canHold = true;
    this.spawn();
  }

  private clearLines(): number {
    const remaining = this.board.filter((row) => row.some((cell) => cell === null));
    const cleared = BOARD_HEIGHT - remaining.length;
    this.board = [
      ...Array.from({ length: cleared }, () => Array<Cell>(BOARD_WIDTH).fill(null)),
      ...remaining,
    ];
    return cleared;
  }

  private applyScore(cleared: number, spin: 'full' | 'mini' | null): void {
    let base = 0;
    let difficult = cleared === 4;
    if (spin === 'full') {
      base = [400, 800, 1200, 1600][cleared]!;
      difficult = true;
    } else if (spin === 'mini') {
      base = [100, 200, 400][cleared] ?? 100;
      difficult = true;
    } else {
      base = [0, 100, 300, 500, 800][cleared]!;
    }

    if (cleared > 0) {
      this.combo += 1;
      this.score += base * this.level;
      if (difficult && this.backToBack) this.score += Math.floor(base * this.level * 0.5);
      if (this.combo > 0) this.score += 50 * this.combo * this.level;
      this.backToBack = difficult;
      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;
    } else {
      this.combo = -1;
      if (spin === 'full' || spin === 'mini') this.score += base * this.level;
    }
  }

  private tSpinKind(): 'full' | 'mini' | null {
    if (this.active.type !== 'T' || !this.lastMoveWasRotation) return null;
    const { x, y } = this.active;
    const corners = [{ x, y }, { x: x + 2, y }, { x: x + 2, y: y + 2 }, { x, y: y + 2 }];
    const occupied = corners.map((point) =>
      point.x < 0 || point.x >= BOARD_WIDTH || point.y < 0 || point.y >= BOARD_HEIGHT || this.board[point.y]![point.x] !== null,
    );
    if (occupied.filter(Boolean).length < 3) return null;
    const fronts = [[0, 1], [1, 2], [2, 3], [3, 0]][this.active.rotation]!;
    return (occupied[fronts[0]!] && occupied[fronts[1]!]) || this.lastKickIndex === 4 ? 'full' : 'mini';
  }
}
