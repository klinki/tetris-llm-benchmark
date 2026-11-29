import { TetrisGame } from "./engine.js";
import { InputController } from "./input.js";
import { TetrisRenderer } from "./renderer.js";
import type { GameSnapshot } from "./types.js";

function requireElement<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required DOM element: #${id}`);
  }
  return el as T;
}

const boardCanvas = requireElement<HTMLCanvasElement>("board-canvas");
const holdCanvas = requireElement<HTMLCanvasElement>("hold-canvas");
const nextCanvas = requireElement<HTMLCanvasElement>("next-canvas");

const scoreEl = requireElement<HTMLElement>("score-value");
const levelEl = requireElement<HTMLElement>("level-value");
const linesEl = requireElement<HTMLElement>("lines-value");
const statusEl = requireElement<HTMLElement>("clear-status");

const game = new TetrisGame();
const renderer = new TetrisRenderer(boardCanvas, holdCanvas, nextCanvas);
const input = new InputController(game);
input.attach();

let lastFrameTime = performance.now();
let lastClearId = 0;
let statusTimeoutId: number | null = null;

function updateHud(snapshot: GameSnapshot): void {
  scoreEl.textContent = snapshot.score.toLocaleString();
  levelEl.textContent = String(snapshot.level);
  linesEl.textContent = String(snapshot.lines);

  if (snapshot.lastClear && snapshot.lastClear.id !== lastClearId) {
    lastClearId = snapshot.lastClear.id;
    const comboText = snapshot.lastClear.combo > 0 ? ` · ${snapshot.lastClear.combo} COMBO` : "";
    statusEl.textContent = `${snapshot.lastClear.label}${comboText}`;
    if (statusTimeoutId !== null) {
      window.clearTimeout(statusTimeoutId);
    }
    statusTimeoutId = window.setTimeout(() => {
      statusEl.textContent = "";
      statusTimeoutId = null;
    }, 1400);
  }
}

function frame(now: number): void {
  // Clamp delta to avoid huge jumps after tab switch
  const dtMs = Math.min(now - lastFrameTime, 100);
  lastFrameTime = now;

  input.update(dtMs);
  game.tick(dtMs, input.isSoftDropping());

  const snapshot = game.getSnapshot();
  renderer.render(snapshot);
  updateHud(snapshot);

  window.requestAnimationFrame(frame);
}

renderer.render(game.getSnapshot());
window.requestAnimationFrame(frame);
