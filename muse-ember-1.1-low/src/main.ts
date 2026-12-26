import {
  TetrisGame, COLORS, WIDTH, VISIBLE_HEIGHT, BUFFER_ROWS, HEIGHT,
  cellsOf, type PieceType, type ActivePiece,
} from "./logic.js";

const CELL = 30;
const DAS_MS = 150;
const ARR_MS = 40;

const canvas = document.getElementById("board") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const holdCanvas = document.getElementById("hold") as HTMLCanvasElement;
const nextCanvas = document.getElementById("next") as HTMLCanvasElement;
const scoreEl = document.getElementById("score")!;
const linesEl = document.getElementById("lines")!;
const levelEl = document.getElementById("level")!;
const overlayEl = document.getElementById("overlay")!;
const restartBtn = document.getElementById("restart") as HTMLButtonElement;

canvas.width = WIDTH * CELL;
canvas.height = VISIBLE_HEIGHT * CELL;

const game = new TetrisGame();

// --- rendering ------------------------------------------------------------

function drawBlock(
  c: CanvasRenderingContext2D, gx: number, gy: number, type: PieceType, ghost = false,
): void {
  const x = gx * CELL, y = gy * CELL;
  c.fillStyle = COLORS[type];
  if (ghost) {
    c.globalAlpha = 0.25;
    c.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
    c.globalAlpha = 1;
    c.strokeStyle = COLORS[type];
    c.lineWidth = 2;
    c.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
    return;
  }
  c.fillRect(x, y, CELL, CELL);
  c.fillStyle = "rgba(255,255,255,0.35)";
  c.fillRect(x, y, CELL, 5);
  c.fillRect(x, y, 5, CELL);
  c.fillStyle = "rgba(0,0,0,0.30)";
  c.fillRect(x, y + CELL - 5, CELL, 5);
  c.fillRect(x + CELL - 5, y, 5, CELL);
  c.strokeStyle = "rgba(0,0,0,0.45)";
  c.lineWidth = 1;
  c.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
}

function drawPanelPiece(
  c: CanvasRenderingContext2D, type: PieceType, cx: number, cy: number, dim: boolean,
): void {
  const probe: ActivePiece = { type, rotation: 0, x: 0, y: 0 };
  const cells = cellsOf(probe);
  const minX = Math.min(...cells.map((v) => v.x)), maxX = Math.max(...cells.map((v) => v.x));
  const minY = Math.min(...cells.map((v) => v.y)), maxY = Math.max(...cells.map((v) => v.y));
  const w = (maxX - minX + 1) * CELL, h = (maxY - minY + 1) * CELL;
  c.save();
  if (dim) c.globalAlpha = 0.35;
  for (const cell of cells) {
    c.save();
    c.translate(cx + (cell.x - minX) * CELL - w / 2, cy + (cell.y - minY) * CELL - h / 2);
    drawBlockAt(c, type);
    c.restore();
  }
  c.restore();
}

function drawBlockAt(c: CanvasRenderingContext2D, type: PieceType): void {
  c.fillStyle = COLORS[type];
  c.fillRect(0, 0, CELL, CELL);
  c.fillStyle = "rgba(255,255,255,0.35)";
  c.fillRect(0, 0, CELL, 5);
  c.fillRect(0, 0, 5, CELL);
  c.fillStyle = "rgba(0,0,0,0.30)";
  c.fillRect(0, CELL - 5, CELL, 5);
  c.fillRect(CELL - 5, 0, 5, CELL);
  c.strokeStyle = "rgba(0,0,0,0.45)";
  c.strokeRect(0.5, 0.5, CELL - 1, CELL - 1);
}

function draw(): void {
  ctx.fillStyle = "#111318";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let x = 1; x < WIDTH; x++) {
    ctx.beginPath(); ctx.moveTo(x * CELL + 0.5, 0); ctx.lineTo(x * CELL + 0.5, canvas.height); ctx.stroke();
  }
  for (let y = 1; y < VISIBLE_HEIGHT; y++) {
    ctx.beginPath(); ctx.moveTo(0, y * CELL + 0.5); ctx.lineTo(canvas.width, y * CELL + 0.5); ctx.stroke();
  }

  // Locked cells (visible rows only).
  for (let y = BUFFER_ROWS; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const t = game.board[y][x];
      if (t) drawBlock(ctx, x, y - BUFFER_ROWS, t);
    }
  }

  if (game.active && !game.gameOver) {
    const ghost = game.ghostPiece();
    if (ghost && ghost.y !== game.active.y) {
      for (const cell of cellsOf(ghost)) {
        if (cell.y >= BUFFER_ROWS) drawBlock(ctx, cell.x, cell.y - BUFFER_ROWS, cell.type, true);
      }
    }
    for (const cell of cellsOf(game.active)) {
      if (cell.y >= BUFFER_ROWS) drawBlock(ctx, cell.x, cell.y - BUFFER_ROWS, cell.type);
    }
  }

  // Hold panel.
  const hctx = holdCanvas.getContext("2d")!;
  hctx.fillStyle = "#171a20";
  hctx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);
  if (game.hold) drawPanelPiece(hctx, game.hold, holdCanvas.width / 2, holdCanvas.height / 2, !game.canHold);

  // Next panel.
  const nctx = nextCanvas.getContext("2d")!;
  nctx.fillStyle = "#171a20";
  nctx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  const next = game.nextQueue;
  next.forEach((type, i) => {
    drawPanelPiece(nctx, type, nextCanvas.width / 2, 32 + i * 68, i > 0);
  });

  scoreEl.textContent = String(game.score);
  linesEl.textContent = String(game.lines);
  levelEl.textContent = String(game.level);
  overlayEl.style.display = game.gameOver ? "flex" : "none";
}

// --- input ----------------------------------------------------------------

const held = { left: false, right: false, soft: false };
const das = { left: 0, right: 0, arrLeft: 0, arrRight: 0 };
let now = 0;

function restart(): void {
  game.reset();
  held.left = held.right = held.soft = false;
  game.setSoftDrop(false);
  draw();
}
restartBtn.addEventListener("click", () => { restart(); restartBtn.blur(); });

window.addEventListener("keydown", (e) => {
  if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (game.gameOver) {
    if (e.code === "KeyR") restart();
    return;
  }
  switch (e.code) {
    case "ArrowLeft":
      held.left = true; das.left = now; das.arrLeft = 0; game.moveLeft(); break;
    case "ArrowRight":
      held.right = true; das.right = now; das.arrRight = 0; game.moveRight(); break;
    case "ArrowDown":
      held.soft = true; game.setSoftDrop(true); break;
    case "ArrowUp":
    case "KeyX":
      game.rotateCW(); break;
    case "KeyZ":
    case "ControlLeft":
      game.rotateCCW(); break;
    case "Space":
      game.hardDrop(); break;
    case "KeyC":
      game.holdPiece(); break;
    case "KeyR":
      restart(); break;
  }
  draw();
});

window.addEventListener("keyup", (e) => {
  switch (e.code) {
    case "ArrowLeft": held.left = false; break;
    case "ArrowRight": held.right = false; break;
    case "ArrowDown": held.soft = false; game.setSoftDrop(false); break;
  }
});

window.addEventListener("blur", () => {
  held.left = held.right = held.soft = false;
  game.setSoftDrop(false);
});

// --- main loop --------------------------------------------------------------

let lastTs = performance.now();
function frame(ts: number): void {
  const dt = Math.min(100, ts - lastTs);
  lastTs = ts;
  now = ts;

  if (!game.gameOver) {
    // DAS/ARR auto-shift.
    const dir = held.left ? -1 : held.right ? 1 : 0;
    if (dir !== 0) {
      const start = dir === -1 ? das.left : das.right;
      const arrKey = dir === -1 ? "arrLeft" : "arrRight";
      if (ts - start >= DAS_MS) {
        das[arrKey] += dt;
        while (das[arrKey] >= ARR_MS) {
          das[arrKey] -= ARR_MS;
          if (dir === -1) game.moveLeft(); else game.moveRight();
        }
      }
    }
    game.update(dt);
  }
  draw();
  requestAnimationFrame(frame);
}

draw();
requestAnimationFrame(frame);
