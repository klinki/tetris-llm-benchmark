import { cells, kicks, shuffledBag, type Kind, type Piece } from './pieces.js';
import { emptyRow, HEIGHT, HIDDEN, newSky, STARS, WIDTH } from './sky.js';
import { gravityMs, Score, type Spin } from './score.js';

export const LOCK_MS = 500;
export const MAX_RESETS = 15;
export const PREVIEWS = 5;

export interface Lock {
  piece: Piece;
  rows: number[];
  spin: Spin;
  stars: number;
  completedSky: boolean;
  earned: number;
}

export class Game {
  board = newSky(1);
  active!: Piece;
  held: Kind | null = null;
  canHold = true;
  queue: Kind[] = [];
  score = new Score();
  over = false;
  round = 1;
  stars = 0;
  lastLock: Lock | null = null;

  private fallTime = 0;
  private lockTime = 0;
  private resets = 0;
  private lastKick: number | null = null;

  constructor(private random: () => number = Math.random) {
    this.spawnNext();
  }

  private spawnNext() {
    if (this.queue.length <= PREVIEWS) this.queue.push(...shuffledBag(this.random));
    this.spawn(this.queue.shift()!);
  }

  private spawn(kind: Kind) {
    this.active = { kind, turn: 0, x: (WIDTH - 4) / 2, y: kind === 'I' ? -1 : 0 };
    this.fallTime = this.lockTime = this.resets = 0;
    this.lastKick = null;
    this.over = !this.fits(this.active);
  }

  private occupied(x: number, y: number) {
    return x < 0 || x >= WIDTH || y < -HIDDEN || y >= HEIGHT || this.board[y + HIDDEN][x] !== null;
  }

  private fits({ kind, turn, x, y }: Piece) {
    return cells(kind, turn).every(([dx, dy]) => !this.occupied(x + dx, y + dy));
  }

  private grounded() {
    return !this.fits({ ...this.active, y: this.active.y + 1 });
  }

  landingY() {
    const probe = { ...this.active };
    while (this.fits({ ...probe, y: probe.y + 1 })) probe.y++;
    return probe.y;
  }

  hold() {
    if (this.over || !this.canHold) return false;
    const reserve = this.held;
    this.held = this.active.kind;
    this.canHold = false;
    if (reserve) this.spawn(reserve);
    else this.spawnNext();
    return true;
  }

  private adjust(target: Piece, kick: number | null) {
    if (this.grounded() && this.resets < MAX_RESETS) {
      this.lockTime = 0;
      this.resets++;
    }
    this.lastKick = kick;
    this.active = target;
  }

  move(direction: -1 | 1) {
    const next = { ...this.active, x: this.active.x + direction };
    if (this.over || !this.fits(next)) return false;
    this.adjust(next, null);
    return true;
  }

  rotate(direction: -1 | 1) {
    if (this.over) return false;
    const { kind, turn, x, y } = this.active;
    const nextTurn = (turn + direction + 4) % 4;
    for (const [test, [dx, dy]] of kicks(kind, turn, nextTurn).entries()) {
      const next = { kind, turn: nextTurn, x: x + dx, y: y - dy };
      if (this.fits(next)) {
        this.adjust(next, test);
        return true;
      }
    }
    return false;
  }

  private descend(distance: number, points: number) {
    this.active.y += distance;
    this.score.total += points * distance;
    this.lastKick = null;
    this.fallTime = 0;
  }

  softDrop() {
    if (this.over || this.grounded()) return false;
    this.descend(1, 1);
    return true;
  }

  hardDrop() {
    if (this.over) return;
    const distance = this.landingY() - this.active.y;
    if (distance > 0) this.descend(distance, 2);
    this.lock();
  }

  // Consume time up to each event. Landing partway through a frame only
  // counts the rest of that frame toward the lock delay.
  tick(ms: number, soft = false) {
    while (ms > 0 && !this.over) {
      if (this.grounded()) {
        const wait = LOCK_MS - this.lockTime;
        if (ms < wait) {
          this.lockTime += ms;
          break;
        }
        ms -= wait;
        this.lock();
      } else {
        const interval = gravityMs(this.score.level) / (soft ? 20 : 1);
        const wait = Math.max(0, interval - this.fallTime);
        if (ms < wait) {
          this.fallTime += ms;
          break;
        }
        ms -= wait;
        this.descend(1, soft ? 1 : 0);
      }
    }
  }

  private spin(): Spin {
    if (this.active.kind !== 'T' || this.lastKick === null) return 'none';
    const { x, y, turn } = this.active;
    const corners = [
      this.occupied(x, y), this.occupied(x + 2, y),
      this.occupied(x + 2, y + 2), this.occupied(x, y + 2),
    ];
    if (corners.filter(Boolean).length < 3) return 'none';
    const front = corners[turn] && corners[(turn + 1) % 4];
    return front || this.lastKick === 4 ? 'full' : 'mini';
  }

  private lock() {
    const piece = this.active;
    const spin = this.spin();
    const blocks = cells(piece.kind, piece.turn);
    if (blocks.every(([, dy]) => piece.y + dy < 0)) {
      this.over = true;
      return;
    }
    for (const [dx, dy] of blocks) {
      this.board[HIDDEN + piece.y + dy][piece.x + dx] = { kind: piece.kind, star: false };
    }

    const rows: number[] = [];
    let stars = 0;
    this.board = this.board.filter((row, i) => {
      if (row.includes(null)) return true;
      rows.push(i - HIDDEN);
      stars += row.filter(cell => cell?.star).length;
      return false;
    });
    this.board.unshift(...rows.map(emptyRow));
    this.stars += stars;
    const completedSky = this.stars === STARS;
    const empty = rows.length > 0 && this.board.every(row => row.every(cell => !cell));
    const earned = this.score.award(rows.length, spin, empty, completedSky);
    this.lastLock = { piece, rows, spin, stars, completedSky, earned };

    if (completedSky) {
      this.board = newSky(++this.round);
      this.stars = 0;
    }
    this.canHold = true;
    this.spawnNext();
  }
}
