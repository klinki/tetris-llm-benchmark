import { COLS, COLORS, HIDDEN_ROWS, NEXT_COUNT, PieceType, VISIBLE_ROWS } from './constants.js';
import { Game } from './engine.js';
import { SHAPES } from './tetromino.js';

const CELL = 30;
const canvas = document.getElementById('board') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const holdCanvas = document.getElementById('hold') as HTMLCanvasElement;
const holdCtx = holdCanvas.getContext('2d')!;
const nextCanvas = document.getElementById('next') as HTMLCanvasElement;
const nextCtx = nextCanvas.getContext('2d')!;

const scoreEl = document.getElementById('score')!;
const levelEl = document.getElementById('level')!;
const linesEl = document.getElementById('lines')!;
const overlayEl = document.getElementById('overlay')!;

const game = new Game();

function drawCell(context: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, alpha = 1): void {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  context.restore();
}

function drawMini(context: CanvasRenderingContext2D, type: PieceType | null, offsetY: number): void {
  if (!type) return;
  const grid = SHAPES[type][0];
  const cells: Array<[number, number]> = [];
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] !== '.') cells.push([x, y]);
    }
  }
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const w = Math.max(...xs) - Math.min(...xs) + 1;
  const h = Math.max(...ys) - Math.min(...ys) + 1;
  const size = 22;
  const ox = (120 - w * size) / 2 - Math.min(...xs) * size;
  const oy = offsetY + (64 - h * size) / 2 - Math.min(...ys) * size;
  for (const [x, y] of cells) {
    drawCell(context, (ox / size) + x, (oy / size) + y, size, COLORS[type]);
  }
}

function render(): void {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = HIDDEN_ROWS; y < HIDDEN_ROWS + VISIBLE_ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = game.board[y][x];
      if (cell) drawCell(ctx, x, y - HIDDEN_ROWS, CELL, COLORS[cell]);
      else {
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.strokeRect(x * CELL, (y - HIDDEN_ROWS) * CELL, CELL, CELL);
      }
    }
  }

  if (game.active) {
    const { type, rotation, x, y } = game.active;
    const gy = game.ghostY();
    const grid = SHAPES[type][rotation];
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] === '.') continue;
        const py = y + r - HIDDEN_ROWS;
        const pgy = gy + r - HIDDEN_ROWS;
        if (pgy >= 0) drawCell(ctx, x + c, pgy, CELL, COLORS[type], 0.22);
        if (py >= 0) drawCell(ctx, x + c, py, CELL, COLORS[type]);
      }
    }
  }

  holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
  drawMini(holdCtx, game.hold, 12);
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  game.queue.slice(0, NEXT_COUNT).forEach((t, i) => drawMini(nextCtx, t, i * 74 + 8));

  scoreEl.textContent = String(game.score);
  levelEl.textContent = String(game.level);
  linesEl.textContent = String(game.lines);
  overlayEl.classList.toggle('hidden', !game.gameOver);
}

const keys = new Set<string>();
let leftRepeat = 0;
let rightRepeat = 0;
let softRepeat = 0;

const DAS = 150;
const ARR = 35;

window.addEventListener('keydown', (e) => {
  const blocked = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'];
  if (blocked.includes(e.code)) e.preventDefault();

  if (e.code === 'KeyR' && game.gameOver) {
    game.reset();
    keys.clear();
    return;
  }
  if (e.repeat || game.gameOver) return;
  keys.add(e.code);

  switch (e.code) {
    case 'ArrowLeft': game.move(-1); leftRepeat = -DAS; break;
    case 'ArrowRight': game.move(1); rightRepeat = -DAS; break;
    case 'ArrowUp':
    case 'KeyX': game.rotate(1); break;
    case 'KeyZ':
    case 'ControlLeft':
    case 'ControlRight': game.rotate(-1); break;
    case 'Space': game.hardDrop(); break;
    case 'KeyC': game.holdPiece(); break;
    case 'ArrowDown': game.softDrop(); softRepeat = 0; break;
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

function handleHeld(dt: number): void {
  if (keys.has('ArrowLeft') && !keys.has('ArrowRight')) {
    leftRepeat += dt;
    while (leftRepeat >= ARR) { game.move(-1); leftRepeat -= ARR; }
  } else leftRepeat = 0;

  if (keys.has('ArrowRight') && !keys.has('ArrowLeft')) {
    rightRepeat += dt;
    while (rightRepeat >= ARR) { game.move(1); rightRepeat -= ARR; }
  } else rightRepeat = 0;

  if (keys.has('ArrowDown')) {
    softRepeat += dt;
    while (softRepeat >= 45) { game.softDrop(); softRepeat -= 45; }
  } else softRepeat = 0;
}

let last = performance.now();
function loop(now: number): void {
  const dt = Math.min(now - last, 100);
  last = now;
  handleHeld(dt);
  game.update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
