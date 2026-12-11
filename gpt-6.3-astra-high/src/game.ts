export const WIDTH = 12;
export const HEIGHT = 20;
export const LOCK_MS = 500;
const MAX_RESETS = 15;

export const shapes = {
  crown: ['#.#', '###'],
  shuttle: ['###'],
  stair: ['##.', '.##'],
  wing: ['#.', '##'],
  kite: ['###', '.#.'],
  boot: ['..#', '###'],
  sail: ['##', '##', '#.'],
};

export type Kind = keyof typeof shapes;
export type Cell = { kind: Kind; star: boolean };
type Point = { x: number; y: number };
type Piece = Point & { kind: Kind; rotation: number };
export type Row = (Cell | null)[];
export type Action = 'left' | 'right' | 'cw' | 'ccw' | 'soft' | 'drop' | 'hold';
export type Phase = 'ready' | 'playing' | 'paused' | 'over';

function rotations(kind: Kind) {
  let blocks: (Point & { star: boolean })[] = [];
  shapes[kind].forEach((row, y) => [...row].forEach((s, x) => {
    if (s === '#') blocks.push({ x, y, star: kind === 'crown' && x === 1 });
  }));
  return Array.from({ length: 4 }, () => {
    const current = blocks;
    const bottom = Math.max(...current.map(b => b.y));
    blocks = current.map(({ x, y, star }) => ({ x: bottom - y, y: x, star }));
    return current;
  });
}

const kinds = Object.keys(shapes) as Kind[];
const patterns = new Map(kinds.map(kind => [kind, rotations(kind)]));
export function pattern(kind: Kind, rotation = 0) {
  return patterns.get(kind)![rotation];
}

export function gravity(level: number) {
  return Math.max(55, 1000 * 0.82 ** (level - 1));
}

function emptyRow(): Row {
  return Array(WIDTH).fill(null);
}

// A small starting landscape. The first crown fits the gap in the fourth row.
function landscape(): Row[] {
  const tiles = { G: 'wing', B: 'boot', O: 'sail', C: 'shuttle', V: 'kite',
    R: 'stair', Y: 'crown' } as const;
  const start = [
    '...........B',
    'G........OOB',
    'GG.V...COOBB',
    'RRVV...CCCGG',
    'YRRVB.BOOOGG',
    'YYYBB.BCCCVV',
  ];
  return [...Array.from({ length: HEIGHT - start.length }, emptyRow),
    ...start.map(row => [...row].map((s, x) => s === '.' ? null :
      { kind: tiles[s as keyof typeof tiles], star: s === 'Y' && x === 1 }))];
}

export class Game {
  board = landscape();
  queue: Kind[] = [];
  held: Kind | null = null;
  canHold = true;
  active!: Piece;
  phase: Phase = 'ready';
  score = 0;
  lines = 0;
  combo = 0;
  locks = 0;
  lastClear: number[] = [];
  private fallTime = 0;
  private lockTime = 0;
  private resets = 0;

  constructor(private random = Math.random) {
    this.refill(true);
    this.spawn(this.next());
    this.active.y = 3;
  }

  get level() { return 1 + Math.floor(this.lines / 8); }

  private refill(first = false) {
    const bag = [...kinds];
    // Reserve the first crown for the opening move.
    for (let i = bag.length - 1; i > 0; i--) {
      const min = first ? 1 : 0;
      const j = min + Math.floor(this.random() * (i + 1 - min));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.queue.push(...bag);
  }

  private next() {
    const kind = this.queue.shift()!;
    if (this.queue.length < 4) this.refill();
    return kind;
  }

  private spawn(kind: Kind) {
    const x = Math.floor((WIDTH - shapes[kind][0].length) / 2);
    this.active = { x, y: 0, kind, rotation: 0 };
    this.fallTime = this.lockTime = this.resets = 0;
    if (!this.fits(this.active)) this.phase = 'over';
  }

  private fits(piece: Piece) {
    return pattern(piece.kind, piece.rotation).every(block => {
      const x = piece.x + block.x, y = piece.y + block.y;
      return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT && !this.board[y][x];
    });
  }

  private grounded() {
    return !this.fits({ ...this.active, y: this.active.y + 1 });
  }

  get landingY() {
    const probe = { ...this.active };
    while (this.fits(probe)) probe.y++;
    return probe.y - 1;
  }

  private adjust(target: Piece) {
    if (!this.fits(target)) return false;
    if (this.grounded() && this.resets < MAX_RESETS) {
      this.lockTime = 0;
      this.resets++;
    }
    this.active = target;
    return true;
  }

  private rotate(direction: number) {
    const p = this.active;
    const rotation = (p.rotation + direction + 4) % 4;
    // Keep the pivot near the center, then try space alongside a wall or floor.
    const delta = shapes[p.kind][0].length - shapes[p.kind].length;
    const shift = (p.rotation % 2 ? -1 : 1) * Math.round(delta / 2);
    const kicks = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1]];
    return kicks.some(([dx, dy]) => this.adjust({
      kind: p.kind, rotation, x: p.x + shift + dx, y: p.y - shift + dy,
    }));
  }

  private descend() {
    if (this.grounded()) return false;
    this.active.y++;
    this.fallTime = 0;
    return true;
  }

  act(action: Action) {
    if (this.phase === 'paused' || this.phase === 'over') return false;
    this.phase = 'playing';
    const p = this.active;
    switch (action) {
      case 'left':
      case 'right':
        return this.adjust({ ...p, x: p.x + (action === 'left' ? -1 : 1) });
      case 'cw':
      case 'ccw':
        return this.rotate(action === 'cw' ? 1 : -1);
      case 'soft':
        if (!this.descend()) return false;
        this.score++;
        return true;
      case 'drop': {
        const target = this.landingY;
        this.score += (target - p.y) * 2;
        p.y = target;
        this.lock();
        return true;
      }
      case 'hold':
        if (!this.canHold) return false;
        this.spawn(this.held ?? this.next());
        this.held = p.kind;
        this.canHold = false;
        return true;
    }
  }

  advance(ms: number) {
    if (this.phase !== 'playing') return;
    while (ms > 0) {
      if (this.grounded()) {
        this.lockTime += ms;
        if (this.lockTime >= LOCK_MS) this.lock();
        return;
      }
      const step = Math.min(ms, gravity(this.level) - this.fallTime);
      this.fallTime += step;
      ms -= step;
      if (this.fallTime >= gravity(this.level)) this.descend();
    }
  }

  private lock() {
    const { x, y, kind, rotation } = this.active;
    for (const block of pattern(kind, rotation)) {
      this.board[y + block.y][x + block.x] = { kind, star: block.star };
    }
    this.lastClear = [];
    let stars = 0;
    this.board = this.board.filter((row, i) => {
      if (row.includes(null)) return true;
      this.lastClear.push(i);
      stars += row.filter(tile => tile?.star).length;
      return false;
    });
    const count = this.lastClear.length;
    this.board.unshift(...Array.from({ length: count }, emptyRow));
    if (count) {
      this.score += (100 * count ** 2 + 250 * stars + 50 * this.combo) * this.level;
      this.lines += count;
      this.combo++;
    } else {
      this.combo = 0;
    }
    this.locks++;
    this.canHold = true;
    this.spawn(this.next());
  }
}
