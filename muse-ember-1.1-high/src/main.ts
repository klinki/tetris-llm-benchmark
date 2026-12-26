// Browser front-end: rendering, keyboard input (with DAS/ARR auto-repeat)
// and the requestAnimationFrame game loop. All rules live in tetris.ts.
import {
  TetrisGame, COLS, VISIBLE_ROWS, VISIBLE_TOP,
  ROTATIONS, type PieceType,
} from './tetris.js';

const COLORS: Record<PieceType, string> = {
  I: '#00d8d8', J: '#3060f0', L: '#f09800', O: '#f0e040',
  S: '#40d040', T: '#a040f0', Z: '#f04040',
};

const CELL = 30;
const MINI_CELL = 16;
const DAS_MS = 140; // delayed auto shift
const ARR_MS = 25; // auto repeat rate

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing #${id}`);
  return node as T;
}

const boardCanvas = el<HTMLCanvasElement>('board');
const holdCanvas = el<HTMLCanvasElement>('hold');
const nextCanvas = el<HTMLCanvasElement>('next');
const scoreEl = el('score');
const linesEl = el('lines');
const levelEl = el('level');
const timeEl = el('time');
const gameOverEl = el('gameover');
const finalStatsEl = el('final-stats');

const game = new TetrisGame();

// --- key state / DAS-ARR ---------------------------------------------------

let softDropHeld = false;
let heldDir: -1 | 0 | 1 = 0;
let dirSinceMs = 0;
let lastRepeatMs = 0;

function pressDirection(dir: -1 | 1, nowMs: number): void {
  game.move(dir);
  heldDir = dir;
  dirSinceMs = nowMs;
  lastRepeatMs = nowMs;
}

function applyAutoRepeat(nowMs: number): void {
  if (heldDir === 0) return;
  if (nowMs - dirSinceMs < DAS_MS) return;
  if (nowMs - lastRepeatMs >= ARR_MS) {
    game.move(heldDir);
    lastRepeatMs = nowMs;
  }
}

// --- input -----------------------------------------------------------------

window.addEventListener('keydown', (e) => {
  const now = performance.now();
  switch (e.code) {
    case 'ArrowLeft':
      e.preventDefault();
      if (!e.repeat) pressDirection(-1, now);
      break;
    case 'ArrowRight':
      e.preventDefault();
      if (!e.repeat) pressDirection(1, now);
      break;
    case 'ArrowDown':
      e.preventDefault();
      softDropHeld = true;
      break;
    case 'ArrowUp':
    case 'KeyX':
      e.preventDefault();
      if (!e.repeat) game.rotate(1);
      break;
    case 'KeyZ':
    case 'ControlLeft':
      e.preventDefault();
      if (!e.repeat) game.rotate(-1);
      break;
    case 'Space':
      e.preventDefault();
      if (!e.repeat) game.hardDrop();
      break;
    case 'KeyC':
      if (!e.repeat) game.holdPiece();
      break;
    case 'KeyR':
      if (!e.repeat && game.gameOver) restart();
      break;
  }
});

window.addEventListener('keyup', (e) => {
  switch (e.code) {
    case 'ArrowDown':
      softDropHeld = false;
      break;
    case 'ArrowLeft':
      if (heldDir === -1) heldDir = 0;
      break;
    case 'ArrowRight':
      if (heldDir === 1) heldDir = 0;
      break;
  }
});

function restart(): void {
  game.reset();
  heldDir = 0;
  softDropHeld = false;
}

el<HTMLButtonElement>('restart').addEventListener('click', restart);

// --- drawing ---------------------------------------------------------------

function drawBlock(
  ctx: CanvasRenderingContext2D,
  px: number, py: number, size: number, color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(px, py, size, size);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(px, py, size, size * 0.22);
  ctx.fillRect(px, py, size * 0.22, size);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(px, py + size * 0.78, size, size * 0.22);
  ctx.fillRect(px + size * 0.78, py, size * 0.22, size);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
}

function drawBoard(): void {
  const ctx = boardCanvas.getContext('2d')!;
  ctx.fillStyle = '#111318';
  ctx.fillRect(0, 0, boardCanvas.width, boardCanvas.height);

  // Grid over the visible field.
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < COLS; x++) {
    ctx.moveTo(x * CELL + 0.5, 0);
    ctx.lineTo(x * CELL + 0.5, boardCanvas.height);
  }
  for (let y = 1; y < VISIBLE_ROWS; y++) {
    ctx.moveTo(0, y * CELL + 0.5);
    ctx.lineTo(boardCanvas.width, y * CELL + 0.5);
  }
  ctx.stroke();

  const toScreen = (cx: number, cy: number): [number, number] =>
    [cx * CELL, (cy - VISIBLE_TOP) * CELL];

  // Locked blocks.
  for (let y = VISIBLE_TOP; y < game.board.length; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = game.board[y][x];
      if (cell) {
        const [px, py] = toScreen(x, y);
        drawBlock(ctx, px + 1, py + 1, CELL - 2, COLORS[cell]);
      }
    }
  }

  const a = game.active;
  if (a && !game.gameOver) {
    // Ghost piece.
    const gy = game.ghostY();
    if (gy !== a.y) {
      ctx.strokeStyle = COLORS[a.type];
      ctx.lineWidth = 2;
      for (const [cx, cy] of game.cellsFor(a.type, a.rotation, a.x, gy)) {
        if (cy < VISIBLE_TOP) continue;
        const [px, py] = toScreen(cx, cy);
        ctx.strokeRect(px + 2, py + 2, CELL - 4, CELL - 4);
      }
    }
    // Active piece (drawn even while partly in the hidden buffer).
    for (const [cx, cy] of game.cellsFor(a.type, a.rotation, a.x, a.y)) {
      if (cy < VISIBLE_TOP) continue;
      const [px, py] = toScreen(cx, cy);
      drawBlock(ctx, px + 1, py + 1, CELL - 2, COLORS[a.type]);
    }
  }
}

function drawPreview(
  canvas: HTMLCanvasElement, type: PieceType | null, dimmed: boolean,
): void {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!type) return;
  const cells = ROTATIONS[type][0];
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const w = Math.max(...xs) - Math.min(...xs) + 1;
  const ox = (canvas.width - w * MINI_CELL) / 2 - Math.min(...xs) * MINI_CELL;
  const oy = (canvas.height - (Math.max(...ys) - Math.min(...ys) + 1) * MINI_CELL) / 2
    - Math.min(...ys) * MINI_CELL;
  ctx.globalAlpha = dimmed ? 0.3 : 1;
  for (const [cx, cy] of cells) {
    drawBlock(ctx, ox + cx * MINI_CELL + 1, oy + cy * MINI_CELL + 1, MINI_CELL - 2, COLORS[type]);
  }
  ctx.globalAlpha = 1;
}

function drawSidePanels(): void {
  drawPreview(holdCanvas, game.hold, !game.canHold);

  const ctx = nextCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  // Draw the next five pieces stacked on the single canvas.
  const slotH = nextCanvas.height / 5;
  game.nextQueue.forEach((type, i) => {
    const cells = ROTATIONS[type][0];
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const w = Math.max(...xs) - Math.min(...xs) + 1;
    const h = Math.max(...ys) - Math.min(...ys) + 1;
    const ox = (nextCanvas.width - w * MINI_CELL) / 2 - Math.min(...xs) * MINI_CELL;
    const oy = i * slotH + (slotH - h * MINI_CELL) / 2 - Math.min(...ys) * MINI_CELL;
    for (const [cx, cy] of cells) {
      drawBlock(ctx, ox + cx * MINI_CELL + 1, oy + cy * MINI_CELL + 1, MINI_CELL - 2, COLORS[type]);
    }
  });
}

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function syncHud(): void {
  scoreEl.textContent = String(game.score);
  linesEl.textContent = String(game.lines);
  levelEl.textContent = String(game.level);
  timeEl.textContent = formatTime(game.timeMs);

  if (game.gameOver) {
    gameOverEl.hidden = false;
    finalStatsEl.textContent =
      `Score ${game.score} · Lines ${game.lines} · Level ${game.level}`;
  } else {
    gameOverEl.hidden = true;
  }
}

// --- main loop -------------------------------------------------------------

boardCanvas.width = COLS * CELL;
boardCanvas.height = VISIBLE_ROWS * CELL;
holdCanvas.width = 4 * MINI_CELL;
holdCanvas.height = 3 * MINI_CELL;
nextCanvas.width = 4 * MINI_CELL;
nextCanvas.height = 5 * 3 * MINI_CELL;

let lastFrameMs = performance.now();
function frame(nowMs: number): void {
  const dtMs = Math.min(100, nowMs - lastFrameMs);
  lastFrameMs = nowMs;
  applyAutoRepeat(nowMs);
  game.update(dtMs, softDropHeld);
  drawBoard();
  drawSidePanels();
  syncHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
