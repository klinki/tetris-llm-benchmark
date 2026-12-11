import { bags, cells, kicks, type Piece, type Point, type Shape, type Turn } from './pieces.js';

export const WIDTH = 10;
export const HEIGHT = 18;
export const PREVIEWS = 5;
export const LOCK_MS = 500;
const RESET_LIMIT = 15;
const STARS_PER_WAVE = 3;

export interface Block {
  shape: Shape;
  star: boolean;
}
type Row = (Block | null)[];
type Spin = 'none' | 'mini' | 'full';

export interface Placement {
  rows: number[];
  stars: Point[];
  waveComplete: boolean;
  spin: Spin;
  points: number;
  perfect: boolean;
  piece: Piece;
}

// Lowercase blocks contain stars. Each new deposit enters below the stack.
const deposits = [
  [
    '.........L',
    'J........L',
    'JjJ...T.LL',
    'SOO..TTtZZ',
    'SoO..IIIIZ',
  ],
  [
    'T......JJJ',
    'tT..OO.JZZ',
    'T...OoSSzL',
  ],
  [
    'LLL.....SS',
    'LzZ.OO.SsJ',
    'JJJ.oOIIII',
  ],
  [
    'OO....LLl.',
    'OOSs..LTJJ',
    'ISS..TTTjJ',
  ],
];

function blankRow(): Row {
  return Array(WIDTH).fill(null);
}

export function gravityMs(level: number): number {
  const step = Math.min(level, 15) - 1;
  return 1000 * (0.8 - 0.007 * step) ** step;
}

const points = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};

export class Game {
  board: Row[] = Array.from({ length: HEIGHT }, blankRow);
  active!: Piece;
  readonly next: Shape[] = [];
  held: Shape | null = null;
  canHold = true;
  over = false;
  score = 0;
  lines = 0;
  stars = 0;
  combo = -1;
  backToBack = false;
  onPlace?: (result: Placement) => void;

  private readonly bag;
  private fallTime = 0;
  private lockTime = 0;
  private resets = 0;
  private lastKick: number | null = null;

  constructor(random = Math.random) {
    this.bag = bags(random);
    this.raise(0);
    for (let i = 0; i < PREVIEWS; i++) this.next.push(this.bag.next().value);
    this.spawn(this.takeNext());
    // The opening piece rests below the rim until the player makes a move.
    this.active.y = 2;
  }

  get level() {
    return 1 + Math.floor(this.lines / 10);
  }

  get starCount() {
    return this.stars % STARS_PER_WAVE;
  }

  private raise(wave: number) {
    const index = wave === 0 ? 0 : 1 + (wave - 1) % (deposits.length - 1);
    const rows = deposits[index].map(row => Array.from(row, cell =>
      cell === '.' ? null : { shape: cell.toUpperCase() as Shape, star: cell === cell.toLowerCase() }
    ));
    const displaced = this.board.splice(0, rows.length);
    if (displaced.some(row => row.some(Boolean))) this.over = true;
    this.board.push(...rows);
  }

  private takeNext(): Shape {
    this.next.push(this.bag.next().value);
    return this.next.shift()!;
  }

  private spawn(shape: Shape) {
    this.active = { shape, angle: 0, x: Math.floor((WIDTH - 3) / 2), y: 0 };
    this.fallTime = this.lockTime = this.resets = 0;
    this.lastKick = null;
    if (!this.fits(this.active)) this.over = true;
  }

  private occupied(x: number, y: number) {
    return x < 0 || x >= WIDTH || y >= HEIGHT || (y >= 0 && !!this.board[y][x]);
  }

  private fits({ shape, angle, x, y }: Piece) {
    return cells(shape, angle).every(([dx, dy]) => !this.occupied(x + dx, y + dy));
  }

  private grounded() {
    return !this.fits({ ...this.active, y: this.active.y + 1 });
  }

  get landingY() {
    const ghost = { ...this.active };
    while (this.fits({ ...ghost, y: ghost.y + 1 })) ghost.y++;
    return ghost.y;
  }

  hold(): boolean {
    if (this.over || !this.canHold) return false;
    const incoming = this.held ?? this.takeNext();
    this.held = this.active.shape;
    this.canHold = false;
    this.spawn(incoming);
    return true;
  }

  private adjust(piece: Piece, kick: number | null) {
    if (this.grounded() && this.resets < RESET_LIMIT) {
      this.lockTime = 0;
      this.resets++;
    }
    this.active = piece;
    this.lastKick = kick;
  }

  move(dx: -1 | 1): boolean {
    const piece = { ...this.active, x: this.active.x + dx };
    if (this.over || !this.fits(piece)) return false;
    this.adjust(piece, null);
    return true;
  }

  rotate(turn: Turn): boolean {
    if (this.over) return false;
    const { shape, angle, x, y } = this.active;
    for (const [index, [dx, dy]] of kicks(shape, angle, turn).entries()) {
      const piece = { shape, angle: (angle + turn + 4) % 4, x: x + dx, y: y + dy };
      if (this.fits(piece)) {
        this.adjust(piece, index);
        return true;
      }
    }
    return false;
  }

  softDrop(): boolean {
    if (this.over || this.grounded()) return false;
    this.descend();
    this.score++;
    return true;
  }

  private descend() {
    this.active.y++;
    this.lastKick = null;
    this.fallTime = 0;
  }

  hardDrop() {
    if (this.over) return;
    const distance = this.landingY - this.active.y;
    if (distance > 0) this.lastKick = null;
    this.score += 2 * distance;
    this.active.y += distance;
    this.lock();
  }

  // Consume time up to each event. Landing midway through a frame only
  // spends the remaining fraction of that frame on the lock timer.
  tick(ms: number, soft = false) {
    while (ms > 0 && !this.over) {
      if (this.grounded()) {
        const elapsed = Math.min(ms, LOCK_MS - this.lockTime);
        ms -= elapsed;
        this.lockTime += elapsed;
        if (this.lockTime >= LOCK_MS) this.lock();
      } else {
        const interval = gravityMs(this.level) / (soft ? 20 : 1);
        const elapsed = Math.min(ms, Math.max(0, interval - this.fallTime));
        this.fallTime += elapsed;
        ms -= elapsed;
        if (this.fallTime < interval) break;
        this.descend();
        if (soft) this.score++;
      }
    }
  }

  private spin(): Spin {
    const { x, y, angle, shape } = this.active;
    if (shape !== 'T' || this.lastKick === null) return 'none';
    const corners = [
      this.occupied(x, y), this.occupied(x + 2, y),
      this.occupied(x + 2, y + 2), this.occupied(x, y + 2),
    ];
    if (corners.filter(Boolean).length < 3) return 'none';
    const front = corners[angle] && corners[(angle + 1) % 4];
    return front || this.lastKick === 4 ? 'full' : 'mini';
  }

  private lock() {
    const piece = this.active;
    const { shape, x, y, angle } = piece;
    const spin = this.spin();
    const blocks = cells(shape, angle);
    if (blocks.some(([, dy]) => y + dy < 0)) {
      this.over = true;
      return;
    }
    for (const [dx, dy] of blocks) {
      this.board[y + dy][x + dx] = { shape, star: false };
    }

    const rows: number[] = [];
    const stars: Point[] = [];
    this.board = this.board.filter((row, i) => {
      if (row.includes(null)) return true;
      rows.push(i);
      row.forEach((block, j) => { if (block?.star) stars.push([j, i]); });
      return false;
    });
    const count = rows.length;
    while (this.board.length < HEIGHT) this.board.unshift(blankRow());

    const perfect = count > 0 && this.board.every(row => row.every(cell => !cell));
    const difficult = count === 4 || (count > 0 && spin !== 'none');
    const chain = difficult && this.backToBack;
    if (count > 0) this.backToBack = difficult;
    this.combo = count > 0 ? this.combo + 1 : -1;
    this.stars += stars.length;
    const waveComplete = stars.length > 0 && this.starCount === 0;

    let bonus = points[spin][count] * (chain ? 1.5 : 1);
    bonus += 50 * Math.max(this.combo, 0);
    if (perfect) bonus += [0, 800, 1200, 1800, chain ? 3200 : 2000][count];
    if (waveComplete) bonus += 1000;
    const awarded = bonus * this.level;
    this.score += awarded;
    this.lines += count;
    if (waveComplete) this.raise(this.stars / STARS_PER_WAVE);
    this.canHold = true;
    this.spawn(this.takeNext());
    this.onPlace?.({ rows, stars, waveComplete, spin, points: awarded, perfect, piece });
  }
}
