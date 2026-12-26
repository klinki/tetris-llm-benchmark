/**
 * Browser front-end: canvas rendering, keyboard input with DAS/ARR
 * auto-shift, and the requestAnimationFrame game loop.
 * All game rules live in engine.ts; this file only presents them.
 */

import {
  COLS,
  TetrisGame,
  TOTAL_ROWS,
  type ActivePiece,
} from "./engine.js";
import { getPieceCells, PIECE_COLORS, type PieceType } from "./pieces.js";

// Rows of the board shown on the main canvas: the visible 20 rows plus
// the top two buffer rows where pieces spawn (a "sliver" above the field).
const DISPLAY_TOP_ROW = TOTAL_ROWS - 22;
const DISPLAY_ROWS = 22;

const CELL = 30;
const DAS_MS = 167; // delayed auto shift (Guideline recommendation)
const ARR_MS = 33; // auto-repeat rate

const boardCanvas = document.getElementById("board") as HTMLCanvasElement;
const holdCanvas = document.getElementById("hold") as HTMLCanvasElement;
const nextCanvas = document.getElementById("next") as HTMLCanvasElement;
const scoreEl = document.getElementById("score") as HTMLElement;
const levelEl = document.getElementById("level") as HTMLElement;
const linesEl = document.getElementById("lines") as HTMLElement;
const b2bEl = document.getElementById("b2b") as HTMLElement;
const messageEl = document.getElementById("message") as HTMLElement;
const gameOverEl = document.getElementById("game-over") as HTMLElement;
const finalScoreEl = document.getElementById("final-score") as HTMLElement;
const restartButton = document.getElementById("restart") as HTMLButtonElement;

const bctx = boardCanvas.getContext("2d") as CanvasRenderingContext2D;
const hctx = holdCanvas.getContext("2d") as CanvasRenderingContext2D;
const nctx = nextCanvas.getContext("2d") as CanvasRenderingContext2D;

const game = new TetrisGame();

// Exposed for debugging and automated checks.
const win = window as unknown as Record<string, unknown>;
win.tetrisGame = game;
win.__tetris = game;

// ---------------------------------------------------------------- rendering

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  type: PieceType,
): void {
  const color = PIECE_COLORS[type];
  const inset = 1;
  ctx.fillStyle = color;
  roundRect(ctx, px + inset, py + inset, size - inset * 2, size - inset * 2, 4);
  ctx.fill();
  // Light bevel toward the top-left, shade toward the bottom-right.
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  roundRect(ctx, px + inset, py + inset, size - inset * 2, size * 0.38, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  roundRect(
    ctx,
    px + inset,
    py + size * 0.62,
    size - inset * 2,
    size * 0.36,
    4,
  );
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1;
  roundRect(ctx, px + inset, py + inset, size - inset * 2, size - inset * 2, 4);
  ctx.stroke();
}

function drawGhostCell(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  type: PieceType,
): void {
  ctx.strokeStyle = PIECE_COLORS[type];
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2;
  roundRect(ctx, px + 3, py + 3, size - 6, size - 6, 4);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPieceCells(
  ctx: CanvasRenderingContext2D,
  piece: ActivePiece,
  cellSize: number,
  yOverride?: number,
  ghost = false,
): void {
  const y = yOverride ?? piece.y;
  for (const [cx, cy] of getPieceCells(piece.type, piece.rotation)) {
    const px = (piece.x + cx) * cellSize;
    const py = (y + cy - DISPLAY_TOP_ROW) * cellSize;
    if (ghost) drawGhostCell(ctx, px, py, cellSize, piece.type);
    else drawCell(ctx, px, py, cellSize, piece.type);
  }
}

/** Draw a piece (spawn orientation) centred inside a box, for Hold/Next previews. */
function drawPreview(
  ctx: CanvasRenderingContext2D,
  type: PieceType,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  cellSize: number,
  dimmed: boolean,
): void {
  const cells = getPieceCells(type, 0);
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const w = (Math.max(...xs) - Math.min(...xs) + 1) * cellSize;
  const h = (Math.max(...ys) - Math.min(...ys) + 1) * cellSize;
  const originX = boxX + (boxW - w) / 2 - Math.min(...xs) * cellSize;
  const originY = boxY + (boxH - h) / 2 - Math.min(...ys) * cellSize;
  ctx.save();
  if (dimmed) ctx.globalAlpha = 0.3;
  for (const [cx, cy] of cells) {
    drawCell(ctx, originX + cx * cellSize, originY + cy * cellSize, cellSize, type);
  }
  ctx.restore();
}

let lastScoreText = "";
let lastLevelText = "";
let lastLinesText = "";
let lastMessage = "";
let wasGameOver = false;

function render(): void {
  // Main board.
  bctx.clearRect(0, 0, boardCanvas.width, boardCanvas.height);
  for (let row = 0; row < DISPLAY_ROWS; row++) {
    const boardY = DISPLAY_TOP_ROW + row;
    for (let x = 0; x < COLS; x++) {
      const px = x * CELL;
      const py = row * CELL;
      bctx.fillStyle = (x + row) % 2 === 0 ? "#101736" : "#0c1226";
      bctx.fillRect(px, py, CELL, CELL);
      const value = game.board[boardY][x];
      if (value) drawCell(bctx, px, py, CELL, value);
    }
  }
  if (game.active && !game.gameOver) {
    const ghostY = game.getGhostY();
    if (ghostY !== game.active.y) drawPieceCells(bctx, game.active, CELL, ghostY, true);
    drawPieceCells(bctx, game.active, CELL);
  }

  // Hold preview (dimmed after use until the piece locks).
  const holdCell = 20;
  hctx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
  if (game.holdPiece) {
    drawPreview(hctx, game.holdPiece, 0, 0, holdCanvas.width, holdCanvas.height, holdCell, !game.canHold);
  }

  // Next queue preview.
  const nextCell = 17;
  const slotH = nextCanvas.height / 5;
  nctx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  game.peekNext(5).forEach((type, i) => {
    drawPreview(nctx, type, 0, i * slotH, nextCanvas.width, slotH, nextCell, false);
  });

  // HUD (only touch the DOM when a value actually changes).
  const scoreText = game.score.toLocaleString("en-US");
  const levelText = String(game.level);
  const linesText = String(game.lines);
  if (scoreText !== lastScoreText) {
    scoreEl.textContent = scoreText;
    lastScoreText = scoreText;
  }
  if (levelText !== lastLevelText) {
    levelEl.textContent = levelText;
    lastLevelText = levelText;
  }
  if (linesText !== lastLinesText) {
    linesEl.textContent = linesText;
    lastLinesText = linesText;
  }
  b2bEl.hidden = !game.backToBack;
  if (game.lastClear !== lastMessage) {
    messageEl.textContent = game.lastClear;
    lastMessage = game.lastClear;
  }
  if (game.gameOver && !wasGameOver) {
    finalScoreEl.textContent = game.score.toLocaleString("en-US");
    gameOverEl.hidden = false;
  } else if (!game.gameOver && wasGameOver) {
    gameOverEl.hidden = true;
  }
  wasGameOver = game.gameOver;
}

// -------------------------------------------------------------------- input

const held = { left: false, right: false, softDrop: false };
let dasDirection: -1 | 1 | 0 = 0;
let dasNextAt = 0;

function pressDirection(direction: -1 | 1, now: number): void {
  game.move(direction);
  dasDirection = direction;
  dasNextAt = now + DAS_MS;
  render();
}

function releaseDirection(direction: -1 | 1): void {
  if (direction < 0) held.left = false;
  else held.right = false;
  if (dasDirection === direction) {
    const other = direction < 0 ? held.right : held.left;
    dasDirection = other ? (direction < 0 ? 1 : -1) : 0;
    dasNextAt = performance.now() + DAS_MS;
  }
}

function restart(): void {
  held.left = held.right = held.softDrop = false;
  dasDirection = 0;
  game.reset();
  wasGameOver = false;
  gameOverEl.hidden = true;
  render();
}

/** Accept both physical `code` positions and logical `key` values (synthetic events). */
function eventCode(event: KeyboardEvent): string {
  if (event.code) return event.code;
  switch (event.key) {
    case "ArrowLeft":
    case "ArrowRight":
    case "ArrowUp":
    case "ArrowDown":
      return event.key;
    case " ":
    case "Spacebar":
      return "Space";
    case "Control":
      return event.location === 2 ? "ControlRight" : "ControlLeft";
    default:
      return event.key.length === 1 ? `Key${event.key.toUpperCase()}` : event.key;
  }
}

window.addEventListener("keydown", (event) => {
  const now = performance.now();
  switch (eventCode(event)) {
    case "ArrowLeft":
      event.preventDefault();
      if (!event.repeat) {
        held.left = true;
        pressDirection(-1, now);
      }
      break;
    case "ArrowRight":
      event.preventDefault();
      if (!event.repeat) {
        held.right = true;
        pressDirection(1, now);
      }
      break;
    case "ArrowDown":
      event.preventDefault();
      held.softDrop = true;
      if (!event.repeat) {
        game.softDropStep(); // a tap still moves one cell
        render();
      }
      break;
    case "ArrowUp":
    case "KeyX":
      event.preventDefault();
      if (!event.repeat) {
        game.rotate(1);
        render();
      }
      break;
    case "KeyZ":
    case "ControlLeft":
      if (!event.repeat) {
        game.rotate(-1);
        render();
      }
      break;
    case "Space":
      event.preventDefault();
      if (!event.repeat) {
        game.hardDrop();
        render();
      }
      break;
    case "KeyC":
    case "ShiftLeft":
    case "ShiftRight":
      if (!event.repeat) {
        game.hold();
        render();
      }
      break;
    case "KeyR":
      if (!event.repeat) restart();
      break;
  }
});

window.addEventListener("keyup", (event) => {
  switch (eventCode(event)) {
    case "ArrowLeft":
      releaseDirection(-1);
      break;
    case "ArrowRight":
      releaseDirection(1);
      break;
    case "ArrowDown":
      held.softDrop = false;
      break;
  }
});

window.addEventListener("blur", () => {
  held.left = held.right = held.softDrop = false;
  dasDirection = 0;
});

restartButton.addEventListener("click", () => {
  restart();
  restartButton.blur(); // keep Space/arrows for the game, not the button
});

// ---------------------------------------------------------------- game loop

let lastTime = performance.now();
let lastFrameAt = lastTime;

function step(now: number): void {
  const dtMs = Math.min(now - lastTime, 100);
  lastTime = now;

  // Delayed auto shift: after DAS_MS held, repeat every ARR_MS.
  if (dasDirection !== 0 && now >= dasNextAt) {
    game.move(dasDirection);
    dasNextAt = now + ARR_MS;
  }

  game.update(dtMs, { softDrop: held.softDrop });
  render();
}

function frame(now: number): void {
  lastFrameAt = now;
  step(now);
  requestAnimationFrame(frame);
}

// Fallback for environments where requestAnimationFrame is throttled
// (hidden pages / some headless browsers): keep the game advancing.
setInterval(() => {
  const now = performance.now();
  if (now - lastFrameAt > 350) {
    step(now);
    lastFrameAt = now;
  }
}, 100);

render();
requestAnimationFrame(frame);
