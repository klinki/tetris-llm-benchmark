/**
 * Browser entry point: canvas UI, keyboard input (with DAS/ARR
 * auto-repeat), and the requestAnimationFrame game loop.
 */

import { TetrisGame } from "./game.js";
import { CELL, drawMiniPiece, renderBoard } from "./render.js";

const DAS_MS = 150; // delayed auto shift
const ARR_MS = 33; // auto repeat rate

function mustGet<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
}

const boardCanvas = mustGet<HTMLCanvasElement>("board");
boardCanvas.width = 10 * CELL;
boardCanvas.height = 20 * CELL;
const boardCtx = boardCanvas.getContext("2d") as CanvasRenderingContext2D;

const holdCanvas = mustGet<HTMLCanvasElement>("hold");
const holdCtx = holdCanvas.getContext("2d") as CanvasRenderingContext2D;

const nextCanvas = mustGet<HTMLCanvasElement>("next");
const nextCtx = nextCanvas.getContext("2d") as CanvasRenderingContext2D;

const scoreEl = mustGet("score");
const levelEl = mustGet("level");
const linesEl = mustGet("lines");
const overlayEl = mustGet("overlay");
const overlayTitleEl = mustGet("overlay-title");
const overlayTextEl = mustGet("overlay-text");

const game = new TetrisGame();
let paused = false;

// ------------------------------------------------------------ input state

let heldDirection: -1 | 0 | 1 = 0;
let directionHeldSince = 0;
let lastRepeatAt = 0;
const keysDown = new Set<string>();

function setDirection(direction: -1 | 0 | 1): void {
  if (direction !== heldDirection) {
    heldDirection = direction;
    directionHeldSince = performance.now();
    lastRepeatAt = directionHeldSince;
  }
}

function currentDirection(): -1 | 0 | 1 {
  const left = keysDown.has("ArrowLeft");
  const right = keysDown.has("ArrowRight");
  if (left && right) return heldDirection;
  if (left) return -1;
  if (right) return 1;
  return 0;
}

function handleActionKey(event: KeyboardEvent): boolean {
  const code = event.code;

  if (code === "ArrowLeft" || code === "ArrowRight") {
    event.preventDefault();
    if (!event.repeat) {
      keysDown.add(code);
      const direction = code === "ArrowLeft" ? -1 : 1;
      game.move(direction);
      setDirection(direction as -1 | 1);
      lastRepeatAt = performance.now();
    }
    return true;
  }
  if (code === "ArrowDown") {
    event.preventDefault();
    if (!event.repeat) game.setSoftDrop(true);
    return true;
  }
  if (code === "ArrowUp" || code === "KeyX") {
    event.preventDefault();
    if (!event.repeat) game.rotate(1);
    return true;
  }
  if (code === "KeyZ" || code === "ControlLeft") {
    event.preventDefault();
    if (!event.repeat) game.rotate(-1);
    return true;
  }
  if (code === "Space") {
    event.preventDefault();
    if (!event.repeat) game.hardDrop();
    return true;
  }
  if (code === "KeyC") {
    if (!event.repeat) game.hold();
    return true;
  }
  if (code === "KeyR") {
    if (!event.repeat) restart();
    return true;
  }
  if (code === "KeyP" || code === "Escape") {
    if (!event.repeat) paused = !paused && !game.gameOver;
    return true;
  }
  return false;
}

document.addEventListener("keydown", (event) => {
  if (paused && event.code !== "KeyP" && event.code !== "Escape" && event.code !== "KeyR") {
    if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    return;
  }
  handleActionKey(event);
});

document.addEventListener("keyup", (event) => {
  if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
    keysDown.delete(event.code);
    const direction = currentDirection();
    setDirection(direction);
    if (direction !== 0) lastRepeatAt = performance.now();
  } else if (event.code === "ArrowDown") {
    game.setSoftDrop(false);
  }
});

document.addEventListener("blur", () => {
  keysDown.clear();
  setDirection(0);
  game.setSoftDrop(false);
});

function restart(): void {
  game.reset();
  paused = false;
  keysDown.clear();
  setDirection(0);
  game.setSoftDrop(false);
}

mustGet<HTMLButtonElement>("restart-button").addEventListener("click", (event) => {
  restart();
  (event.currentTarget as HTMLButtonElement).blur();
});
mustGet<HTMLButtonElement>("hold-button").addEventListener("click", (event) => {
  game.hold();
  (event.currentTarget as HTMLButtonElement).blur();
});
mustGet<HTMLButtonElement>("pause-button").addEventListener("click", (event) => {
  if (!game.gameOver) paused = !paused;
  (event.currentTarget as HTMLButtonElement).blur();
});

// ---------------------------------------------------------------- rendering

const NEXT_COUNT = 5;
const NEXT_SLOT_H = 64;

function renderSidePanels(): void {
  drawMiniPiece(holdCtx, game.holdPiece, 0, 0, holdCanvas.width, holdCanvas.height, !game.canHold);

  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const next = game.getNext(NEXT_COUNT);
  next.forEach((type, i) => {
    drawMiniPiece(nextCtx, type, 0, i * NEXT_SLOT_H, nextCanvas.width, NEXT_SLOT_H);
    if (i > 0) {
      nextCtx.fillStyle = "rgba(255,255,255,0.08)";
      nextCtx.fillRect(8, i * NEXT_SLOT_H, nextCanvas.width - 16, 1);
    }
  });

  scoreEl.textContent = game.score.toLocaleString();
  levelEl.textContent = String(game.level);
  linesEl.textContent = String(game.lines);

  if (game.gameOver) {
    overlayTitleEl.textContent = "GAME OVER";
    overlayTextEl.textContent = `Score ${game.score.toLocaleString()} · ${game.lines} lines. Press R to restart.`;
    overlayEl.hidden = false;
  } else if (paused) {
    overlayTitleEl.textContent = "PAUSED";
    overlayTextEl.textContent = "Press P to resume.";
    overlayEl.hidden = false;
  } else {
    overlayEl.hidden = true;
  }
}

// -------------------------------------------------------------------- loop

let lastFrame = performance.now();

function frame(now: number): void {
  const dtMs = Math.min(now - lastFrame, 100);
  lastFrame = now;

  if (!paused && !game.gameOver) {
    // DAS/ARR horizontal auto-repeat.
    if (heldDirection !== 0 && now - directionHeldSince >= DAS_MS && now - lastRepeatAt >= ARR_MS) {
      game.move(heldDirection);
      lastRepeatAt = now;
    }
    game.update(dtMs);
  }

  renderBoard(boardCtx, game);
  renderSidePanels();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
