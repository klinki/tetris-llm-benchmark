import { Game, WIDTH, HEIGHT, PREVIEWS, type Placement } from './game.js';
import { cells, type Shape } from './pieces.js';

// Top edge, face, lower bevel and shadow for each crystal.
const colors: Record<Shape, string[]> = {
  I: ['#9dfbff', '#31def6', '#18a3d8', '#1162ab'],
  J: ['#95c9ff', '#548bff', '#4051eb', '#3223a0'],
  L: ['#ffda8b', '#ff9842', '#f35b20', '#b73428'],
  O: ['#fff8ab', '#ffda42', '#f89b1f', '#b66128'],
  S: ['#acffdb', '#44e996', '#13ba89', '#0b7b76'],
  T: ['#efb1ff', '#c674ff', '#9244f5', '#5a24b6'],
  Z: ['#ffadbf', '#ff547d', '#df3269', '#a4205b'],
};

function surface(id: string) {
  return document.querySelector<HTMLCanvasElement>('#' + id)!.getContext('2d')!;
}

// Paint in a 32-unit square so the previews share the board's pixel detail.
const UNIT = 32;
function tile(ctx: CanvasRenderingContext2D, shape: Shape, x: number, y: number, ghost = false) {
  const [light, face, shade, edge] = colors[shape];
  const left = x * UNIT;
  const top = y * UNIT;
  if (ghost) {
    ctx.fillStyle = face + '32';
    ctx.fillRect(left + 1, top + 1, 30, 30);
    ctx.strokeStyle = face + 'd9';
    ctx.lineWidth = 2;
    ctx.strokeRect(left + 2, top + 2, 28, 28);
    return;
  }
  ctx.fillStyle = edge;
  ctx.fillRect(left + 1, top, 30, 32);
  ctx.fillRect(left, top + 1, 32, 30);
  ctx.fillStyle = shade;
  ctx.fillRect(left + 1, top + 1, 30, 28);
  ctx.fillStyle = light;
  ctx.fillRect(left + 1, top + 1, 30, 4);
  ctx.fillRect(left + 1, top + 4, 3, 21);
  ctx.fillStyle = face;
  ctx.fillRect(left + 4, top + 5, 24, 21);
  ctx.fillRect(left + 3, top + 3, 26, 3);
  ctx.fillStyle = '#ffffffab';
  ctx.fillRect(left + 4, top + 3, 7, 3);
  ctx.fillRect(left + 4, top + 6, 3, 3);
  ctx.fillStyle = '#ffffff35';
  ctx.fillRect(left + 4, top + 23, 24, 3);
}

function preview(ctx: CanvasRenderingContext2D, shape: Shape, y: number, size: number) {
  const points = cells(shape);
  const x = ctx.canvas.width / 2 - (shape === 'I' ? 2 : 1.5) * size;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - (shape === 'I' ? 1.5 : 1) * size));
  ctx.scale(size / UNIT, size / UNIT);
  for (const [dx, dy] of points) tile(ctx, shape, dx, dy);
  ctx.restore();
}

function digits(id: string, value: number, length = 2) {
  const el = document.getElementById(id)!;
  const text = String(value).padStart(length, '0');
  if (text !== el.textContent) el.textContent = text;
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const star = new Image();
star.src = '/star.svg';

export class View {
  private board = surface('board');
  private hold = surface('hold');
  private next = surface('next');
  private stars = document.getElementById('stars')!;
  private message = document.getElementById('message')!;
  private messageTimer = 0;
  private effect?: Placement;
  private effectStart = 0;

  constructor(redraw: () => void) {
    star.onload = redraw;
    const observer = new ResizeObserver(() => {
      for (const ctx of [this.hold, this.next, this.board]) {
        const { canvas } = ctx;
        const scale = Math.max(2, window.devicePixelRatio);
        canvas.width = Math.round(canvas.clientWidth * scale);
        canvas.height = Math.round(canvas.clientHeight * scale);
      }
      redraw();
    });
    for (const ctx of [this.hold, this.next, this.board]) observer.observe(ctx.canvas);
  }

  update(game: Game, best: number) {
    this.drawBoard(game);
    this.drawHold(game);
    this.drawNext(game);
    digits('score', game.score, 6);
    digits('best', best, 6);
    digits('level', game.level);
    digits('lines', game.lines);
    this.stars.setAttribute('aria-label', game.starCount + ' of 3 stars collected');
    [...this.stars.children].forEach((item, i) => item.classList.toggle('found', i < game.starCount));
  }

  private drawHold(game: Game) {
    const ctx = this.hold;
    const { width, height } = ctx.canvas;
    const size = Math.min(width * .18, height * .38);
    ctx.clearRect(0, 0, width, height);
    ctx.canvas.setAttribute('aria-label', game.held ? 'Held ' + game.held : 'Empty');
    if (game.held) {
      ctx.globalAlpha = game.canHold ? 1 : .52;
      preview(ctx, game.held, height / 2, size);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = '#5e5789';
      ctx.fillRect(width / 2 - size * .5, height / 2 - size * .07, size, size * .14);
    }
  }

  private drawNext(game: Game) {
    const ctx = this.next;
    const { width, height } = ctx.canvas;
    const slot = height / PREVIEWS;
    const size = Math.min(width * .17, slot * .34);
    ctx.clearRect(0, 0, width, height);
    ctx.canvas.setAttribute('aria-label', 'Next ' + game.next.join(', '));
    game.next.forEach((shape, i) => {
      if (i) {
        ctx.fillStyle = '#39335f';
        ctx.fillRect(width * .21, Math.round(i * slot), width * .58, 2);
      }
      preview(ctx, shape, slot * (i + .5), size);
    });
  }

  get animating() { return !!this.effect; }

  drawBoard(game: Game) {
    const ctx = this.board;
    const { width, height } = ctx.canvas;
    const w = WIDTH * UNIT, h = HEIGHT * UNIT;
    ctx.setTransform(width / w, 0, 0, height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#201e42';
    for (let x = 1; x < WIDTH; x++) ctx.fillRect(x * UNIT - .5, 0, 1, h);
    for (let y = 1; y < HEIGHT; y++) ctx.fillRect(0, y * UNIT - .5, w, 1);

    game.board.forEach((row, y) => row.forEach((block, x) => {
      if (!block) return;
      tile(ctx, block.shape, x, y);
      if (block.star && star.naturalWidth) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(star, x * UNIT + 4, y * UNIT + 3, 24, 24);
      }
    }));
    if (!game.over) {
      const { shape, angle, x, y } = game.active;
      const bottom = game.landingY;
      for (const [dx, dy] of cells(shape, angle)) {
        if (y !== bottom) tile(ctx, shape, x + dx, bottom + dy, true);
      }
      for (const [dx, dy] of cells(shape, angle)) tile(ctx, shape, x + dx, y + dy);
    }
    if (this.effect) this.flash(this.effect);
  }

  private flash({ rows, stars, piece }: Placement) {
    const t = (performance.now() - this.effectStart) / 340;
    if (t >= 1) {
      this.effect = undefined;
      return;
    }
    const ctx = this.board;
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = .65 * (1 - t) ** 4;
    if (!rows.length) {
      for (const [dx, dy] of cells(piece.shape, piece.angle)) {
        ctx.fillRect((piece.x + dx) * UNIT, (piece.y + dy) * UNIT, UNIT, UNIT);
      }
    }
    for (const y of rows) ctx.fillRect(0, y * UNIT, WIDTH * UNIT, UNIT);
    for (const [x, y] of stars) {
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = '#ffe064';
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5;
        const distance = UNIT * (.5 + t * (2 + i % 2));
        ctx.fillRect((x + .5) * UNIT + Math.cos(a) * distance, (y + .5) * UNIT + Math.sin(a) * distance, 5, 5);
      }
    }
    ctx.restore();
  }

  placed(result: Placement) {
    if (!reducedMotion.matches) {
      this.effect = result;
      this.effectStart = performance.now();
    }
    if (!result.points) return;
    const text = result.waveComplete ? 'Star bonus!' : result.perfect ? 'Perfect clear!' :
      result.spin !== 'none' ? 'Spin!' : ['', 'Single', 'Double', 'Triple', 'Quad!'][result.rows.length];
    this.message.textContent = text + '\n+' + result.points;
    this.message.classList.remove('show');
    this.message.getBoundingClientRect(); // Restart even for consecutive clears.
    this.message.classList.add('show');
    clearTimeout(this.messageTimer);
    this.messageTimer = window.setTimeout(() => this.resetMessage(), 1150);
  }

  private resetMessage() {
    this.message.classList.remove('show');
    this.message.textContent = '';
  }

  reset() {
    this.effect = undefined;
    clearTimeout(this.messageTimer);
    this.resetMessage();
  }
}
