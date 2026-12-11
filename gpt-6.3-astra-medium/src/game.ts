export const width = 12,
  height = 20;
export type Point = [number, number];
// The first tile is the prism and rotation center.
export const shapes: Point[][] = [
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [-1, 0],
    [1, 0],
  ],
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [-1, -1],
    [1, -1],
  ],
  [
    [0, 0],
    [-1, 0],
    [0, -1],
    [1, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, 0],
  ],
  [
    [0, 0],
    [-1, 0],
    [-2, 0],
    [0, -1],
    [0, -2],
  ],
];
export const colors = [
  "#55e8cf",
  "#ff9371",
  "#69baff",
  "#c592ff",
  "#ff719c",
  "#ffcf59",
  "#a4e86b",
];
export interface Piece {
  kind: number;
  x: number;
  y: number;
  angle: number;
}
export function cells(p: Piece): Point[] {
  return shapes[p.kind].map(([x, y]) => {
    for (let i = 0; i < p.angle; i++) [x, y] = [-y, x];
    return [p.x + x, p.y + y];
  });
}
export function bag() {
  const result = shapes.map((_, i) => i);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const row = (): number[] => Array(width).fill(0);
const kicks: Point[] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [-2, 0],
  [2, 0],
  [-1, -1],
  [1, -1],
  [0, -2],
  [0, 1],
];

export class Game {
  // Negative tile IDs identify prisms.
  board = Array.from({ length: height }, row);
  queue = bag();
  active!: Piece;
  held: number | null = null;
  usedHold = false;
  over = false;
  score = 0;
  lines = 0;
  combo = 0;
  bonus = 0;
  private fall = 0;
  private lock = 0;
  private resets = 0;

  constructor() {
    this.spawn();
  }
  get level() {
    return 1 + Math.floor(this.lines / 10);
  }
  get interval() {
    return Math.max(50, 900 * 0.82 ** (this.level - 1));
  }

  private spawn(kind = this.queue.shift()!) {
    if (this.queue.length < 5) this.queue.push(...bag());
    const top = Math.min(...shapes[kind].map(([, y]) => y));
    this.active = { kind, x: Math.floor(width / 2) - 1, y: -top, angle: 0 };
    this.fall = this.lock = this.resets = 0;
    this.over = !this.fits(this.active);
  }
  fits(p: Piece) {
    return cells(p).every(
      ([x, y]) =>
        x >= 0 && x < width && y >= 0 && y < height && !this.board[y][x],
    );
  }
  get grounded() {
    return !this.fits({ ...this.active, y: this.active.y + 1 });
  }
  ghost() {
    const p = { ...this.active };
    while (this.fits({ ...p, y: p.y + 1 })) p.y++;
    return p;
  }
  private adjust(p: Piece) {
    if (this.over || !this.fits(p)) return false;
    if (this.grounded && this.resets < 15) {
      this.lock = 0;
      this.resets++;
    }
    this.active = p;
    return true;
  }
  move(dx: -1 | 1) {
    return this.adjust({ ...this.active, x: this.active.x + dx });
  }
  rotate(direction: -1 | 1) {
    const p = this.active;
    return kicks.some(([dx, dy]) =>
      this.adjust({
        ...p,
        angle: (p.angle + direction + 4) % 4,
        x: p.x + dx,
        y: p.y + dy,
      }),
    );
  }
  hold() {
    if (this.over || this.usedHold) return;
    const previous = this.held;
    this.held = this.active.kind;
    this.usedHold = true;
    this.spawn(previous ?? undefined);
  }
  drop() {
    if (this.over) return;
    const landing = this.ghost();
    this.score += 2 * (landing.y - this.active.y);
    this.active = landing;
    this.place();
  }
  private place() {
    cells(this.active).forEach(([x, y], i) => {
      this.board[y][x] = (this.active.kind + 1) * (i === 0 ? -1 : 1);
    });
    let bonus = 0;
    const remaining = this.board.filter((line) => {
      if (line.includes(0)) return true;
      if (line.filter((tile) => tile < 0).length >= 3) bonus += 500;
      return false;
    });
    const count = height - remaining.length;
    this.combo = count ? this.combo + 1 : 0;
    this.bonus = bonus * this.level;
    if (count) {
      this.score +=
        (count * count * 100 + (this.combo - 1) * 50) * this.level + this.bonus;
      this.lines += count;
      this.board = [...Array.from({ length: count }, row), ...remaining];
    }
    this.usedHold = false;
    this.spawn();
  }
  tick(ms: number, soft = false) {
    if (this.over) return;
    while (ms > 0) {
      if (this.grounded) {
        this.lock += ms;
        if (this.lock >= 500) this.place();
        return;
      }
      const interval = soft ? Math.min(35, this.interval) : this.interval;
      const elapsed = Math.min(ms, Math.max(0, interval - this.fall));
      this.fall += elapsed;
      ms -= elapsed;
      if (this.fall >= interval) {
        this.fall = 0;
        this.active.y++;
        if (soft) this.score++;
      }
    }
  }
}
