import { Game, type Status } from "./game.js";
import { Input, type Command } from "./input.js";
import { Renderer } from "./renderer.js";

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const value = document.getElementById(id);
  if (!value) throw new Error(`Missing element: ${id}`);
  return value as T;
}

const game = new Game();
const board = element<HTMLCanvasElement>("board");
const hold = element<HTMLCanvasElement>("hold");
const next = element<HTMLCanvasElement>("next");
const renderer = new Renderer(board, hold, next);
const dialog = element<HTMLDialogElement>("help-dialog");
const overlay = element("overlay");
const playButton = element<HTMLButtonElement>("play-button");
const pauseButton = element<HTMLButtonElement>("pause-button");
const announcement = element("announcement");
const clearMessage = element("clear-message");
const progress = element("level-progress");
const progressFill = element("progress-fill");
const statusIndicator = element("game-status");
const format = new Intl.NumberFormat("en-US");
const BEST_KEY = "tetrisjs.best.v1";

let best = 0;
try {
  const stored = Number(localStorage.getItem(BEST_KEY));
  if (Number.isSafeInteger(stored) && stored > 0) best = stored;
} catch { /* Storage can be disabled; the game still works. */ }
let bestAtStart = best;
let savedBest = best;
let lastStatus: Status | null = null;
let lastPieces = 0;
let lastTime = performance.now();
let clearUntil = 0;
let resumeAfterHelp = false;

const textElements = new Map<string, HTMLElement>();
function text(id: string, value: string): void {
  let target = textElements.get(id);
  if (!target) {
    target = element(id);
    textElements.set(id, target);
  }
  if (target.textContent !== value) target.textContent = value;
}

function saveBest(): void {
  best = Math.max(best, game.score);
  if (best <= savedBest) return;
  try {
    localStorage.setItem(BEST_KEY, String(best));
    savedBest = best;
  } catch { /* Best remains available for this session. */ }
}

function command(action: Command): void {
  if (dialog.open) return;
  if (action === "primary" && (game.status === "ready" || game.status === "over")) {
    input.clear();
    bestAtStart = best;
    game.start();
    lastPieces = 0;
    clearUntil = 0;
  } else if ((action === "primary" || action === "pause") && game.status === "paused") {
    input.clear();
    game.resume();
  } else if (action === "pause" && game.status === "playing") {
    input.clear();
    game.pause();
  } else if (action === "restart" && game.status === "over") {
    command("primary");
    return;
  } else {
    return;
  }
  lastTime = performance.now();
  board.focus({ preventScroll: true });
  updateUI(lastTime);
}

const input = new Input(game, command, () => dialog.open);
playButton.addEventListener("click", () => command("primary"));
pauseButton.addEventListener("click", () => command("pause"));

element("help-button").addEventListener("click", () => {
  resumeAfterHelp = game.status === "playing";
  input.clear();
  game.pause();
  updateUI(performance.now());
  dialog.showModal();
});
element("close-help").addEventListener("click", () => dialog.close());
element("help-done").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  if (resumeAfterHelp) game.resume();
  resumeAfterHelp = false;
  lastTime = performance.now();
  board.focus({ preventScroll: true });
  updateUI(lastTime);
});
window.addEventListener("pagehide", saveBest);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveBest();
});

function attribute(target: HTMLElement, name: string, value: string): void {
  if (target.getAttribute(name) !== value) target.setAttribute(name, value);
}

function updateUI(now: number): void {
  best = Math.max(best, game.score);
  text("score", String(game.score).padStart(6, "0"));
  text("best", format.format(best));
  text("level", String(game.level).padStart(2, "0"));
  text("lines", String(game.lines).padStart(3, "0"));
  const seconds = Math.floor(game.elapsed / 1000);
  text("time", `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`);
  const levelLines = String(game.lines % 10);
  if (progress.getAttribute("aria-valuenow") !== levelLines) {
    progress.setAttribute("aria-valuenow", levelLines);
    progressFill.style.width = `${Number(levelLines) * 10}%`;
  }
  hold.parentElement!.classList.toggle("unavailable", !game.canHold);
  attribute(hold, "aria-label", game.held ? `Held piece: ${game.held}${game.canHold ? "" : ", available after placing this piece"}` : "No piece held");
  attribute(next, "aria-label", `Next pieces: ${game.next.join(", ")}`);
  text("hold-caption", game.canHold ? "Keep one for later" : "Place a piece to swap");

  if (game.pieces !== lastPieces) {
    lastPieces = game.pieces;
    const clear = game.lastClear;
    if (clear && (clear.rows.length || clear.spin !== "none")) {
      renderer.flash(clear.rows, now);
      const lineNames = ["", "SINGLE", "DOUBLE", "TRIPLE", "TETRIS"];
      const title = clear.perfectClear ? "PERFECT CLEAR"
        : clear.spin !== "none" ? `${clear.spin === "mini" ? "MINI " : ""}T-SPIN${clear.rows.length ? ` ${lineNames[clear.rows.length]}` : ""}`
        : lineNames[clear.rows.length]!;
      const detail = [clear.backToBack ? "BACK-TO-BACK" : "", clear.combo > 0 ? `${clear.combo} COMBO` : "", `+${format.format(clear.points)}`].filter(Boolean).join(" · ");
      text("clear-title", title);
      text("clear-detail", detail);
      clearMessage.classList.remove("visible");
      void clearMessage.offsetWidth;
      clearMessage.classList.add("visible");
      clearUntil = now + 1500;
      announcement.textContent = `${title}. ${detail}. ${game.lines} lines, score ${game.score}.`;
    }
  }
  if (now >= clearUntil || game.status !== "playing") clearMessage.classList.remove("visible");

  if (game.status === lastStatus) return;
  lastStatus = game.status;
  statusIndicator.dataset.state = game.status;
  text("status-label", { ready: "READY", playing: "IN PLAY", paused: "PAUSED", over: "GAME OVER" }[game.status]);
  overlay.hidden = game.status === "playing";
  pauseButton.disabled = game.status === "ready" || game.status === "over";
  pauseButton.setAttribute("aria-label", game.status === "paused" ? "Resume game" : "Pause game");
  text("pause-label", game.status === "paused" ? "Resume" : "Pause");
  if (game.status === "playing") {
    announcement.textContent = "Game in play.";
    return;
  }
  saveBest();
  if (game.status === "paused") {
    text("overlay-eyebrow", "TAKE YOUR TIME");
    text("overlay-title", "A little breather.");
    text("overlay-description", "Your next move can wait.\nPick up where you left off.");
    text("play-button", "Keep playing");
    announcement.textContent = "Game paused. Press P or Enter to resume.";
  } else if (game.status === "over") {
    const record = game.score > bestAtStart;
    text("overlay-eyebrow", record ? "A NEW PERSONAL BEST" : "THERE’S ALWAYS ANOTHER ROUND");
    text("overlay-title", record ? "Your new best." : "Good game.");
    text("overlay-description", `${format.format(game.score)} points · ${game.lines} lines\nReady for another round?`);
    text("play-button", "Play again");
    announcement.textContent = `Game over. Score ${game.score}, ${game.lines} lines.${record ? " New personal best." : ""} Press R or Enter to restart.`;
  }
}

function frame(now: number): void {
  // Background tabs auto-pause. A slow frame should not drop several seconds at once.
  const delta = Math.min(100, Math.max(0, now - lastTime));
  lastTime = now;
  input.update(delta);
  game.update(delta);
  updateUI(now);
  renderer.render(game, now);
  requestAnimationFrame(frame);
}

updateUI(lastTime);
requestAnimationFrame(frame);
