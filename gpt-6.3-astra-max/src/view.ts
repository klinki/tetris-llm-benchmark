import { block, drawStar, preview } from './art.js';
import { PREVIEWS, type Game, type Lock } from './game.js';
import { cells } from './pieces.js';
import { HEIGHT, HIDDEN, STARS, WIDTH } from './sky.js';

const board = document.querySelector<HTMLCanvasElement>('#board')!;
const ctx = board.getContext('2d')!;
const held = document.querySelector<HTMLCanvasElement>('#held')!;
const stars = document.querySelector<HTMLCanvasElement>('#stars')!;
const well = document.querySelector<HTMLElement>('#well')!;
const reward = document.querySelector<HTMLElement>('#reward')!;
const previews = Array.from({ length: PREVIEWS }, () => {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 76;
  document.querySelector('#previews')!.append(canvas);
  return canvas;
});
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const size = 32;
board.width = WIDTH * size * 2;
board.height = HEIGHT * size * 2;
ctx.scale(2, 2);
const background = ctx.createLinearGradient(0, 0, 0, HEIGHT * size);
background.addColorStop(0, '#0f102d');
background.addColorStop(1, '#101432');

export function drawBoard(game: Game) {
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WIDTH * size, HEIGHT * size);
  ctx.fillStyle = '#7773c022';
  for (let x = 1; x < WIDTH; x++) ctx.fillRect(x * size - .5, 0, 1, HEIGHT * size);
  for (let y = 1; y < HEIGHT; y++) ctx.fillRect(0, y * size - .5, WIDTH * size, 1);

  for (let y = 0; y < HEIGHT; y++) {
    game.board[HIDDEN + y].forEach((gem, x) => {
      if (!gem) return;
      block(ctx, gem.kind, x * size, y * size, size);
      if (gem.star) drawStar(ctx, (x + .5) * size, (y + .5) * size, 1.5, true);
    });
  }
  if (game.over) {
    board.setAttribute('aria-label', 'Game over');
    return;
  }
  const { kind, turn, x, y } = game.active;
  const landing = game.landingY();
  for (const [dx, dy] of cells(kind, turn)) {
    block(ctx, kind, (x + dx) * size, (landing + dy) * size, size, true);
  }
  for (const [dx, dy] of cells(kind, turn)) {
    block(ctx, kind, (x + dx) * size, (y + dy) * size, size);
  }
  board.setAttribute('aria-label', `${kind} piece in column ${x + 2}, row ${y + 2}`);
}

function digits(id: string, value: number, length: number) {
  const element = document.getElementById(id)!;
  const text = value.toString().padStart(length, '0');
  if (element.textContent !== text) {
    element.textContent = text;
    element.classList.toggle('long', text.length > 6);
  }
}

export function drawStats(game: Game, best: number) {
  digits('score', game.score.total, 6);
  digits('best', best, 6);
  digits('level', game.score.level, 2);
  digits('lines', game.score.lines, 3);
}

export function drawPanels(game: Game) {
  preview(held, game.held);
  held.parentElement!.classList.toggle('used', !game.canHold);
  previews.forEach((canvas, i) => preview(canvas, game.queue[i]));
  const ctx = stars.getContext('2d')!;
  ctx.clearRect(0, 0, stars.width, stars.height);
  for (let i = 0; i < STARS; i++) drawStar(ctx, 20 + i * 40, 18, 2, i < game.stars);
  const label = `Sky ${game.round} · ${game.stars} of ${STARS} stars rescued`;
  stars.parentElement!.title = label;
  stars.parentElement!.setAttribute('aria-label', label + '. How to play');
}

export function celebrate(lock: Lock) {
  if (!lock.earned) return;
  if (!reducedMotion.matches) {
    if (lock.stars) {
      stars.animate([{ transform: 'scale(1.15)', filter: 'brightness(2)' }, { transform: 'none' }], 450);
    }
    for (const row of lock.rows) {
      const strip = document.createElement('div');
      strip.className = 'flash';
      strip.style.top = `${row + 0.43}em`;
      well.append(strip);
      strip.animate([{ opacity: 1 }, { opacity: 0, transform: 'scaleY(0)' }], 230)
        .onfinish = () => strip.remove();
    }
  }
  const lines = ['', 'Single', 'Double', 'Triple', 'Quad'];
  const action = lock.completedSky ? 'Sky clear!' : lock.spin !== 'none' ? 'T-spin' : lines[lock.rows.length];
  reward.textContent = action.toUpperCase() + '\n+' + lock.earned;
  reward.getAnimations().forEach(animation => animation.cancel());
  reward.animate([
    { opacity: 1, transform: 'none' },
    { opacity: 1, offset: .62 },
    { opacity: 0, transform: reducedMotion.matches ? 'none' : 'translateY(-1.6em)' },
  ], { duration: 980, fill: 'forwards' });
}
