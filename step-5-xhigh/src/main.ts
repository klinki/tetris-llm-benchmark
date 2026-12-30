import { TetrisGame } from "./game.js";
import { drawBoard, drawHold, drawNext, prepareCanvas } from "./renderer.js";

const $ = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
};

const game = new TetrisGame();
const boardCanvas = $<HTMLCanvasElement>("board");
const holdCanvas = $<HTMLCanvasElement>("hold");
const nextCanvas = $<HTMLCanvasElement>("next");
const boardCtx = prepareCanvas(boardCanvas, 300, 600);
const holdCtx = prepareCanvas(holdCanvas, 144, 92);
const nextCtx = prepareCanvas(nextCanvas, 144, 340);

const scoreEl = $("score");
const levelEl = $("level");
const linesEl = $("lines");
const statusEl = $("status");
const statusDot = $("status-dot");
const progress = $("progress");
const progressText = $("level-progress");
const overlay = $("overlay");
const overlayEyebrow = $("overlay-eyebrow");
const overlayTitle = $("overlay-title");
const overlayMessage = $("overlay-message");
const overlayHint = $("overlay-hint");
const actionButton = $<HTMLButtonElement>("action-button");

const DAS_MS = 145;
const ARR_MS = 38;
const SOFT_DROP_MS = 40;

type HeldAction = "left" | "right" | "down";
interface RepeatState {
  action: HeldAction;
  elapsed: number;
  repeating: boolean;
}
const held = new Map<HeldAction, RepeatState>();
let lastFrame = performance.now();
let clearMessage: string | null = null;
let clearMessageUntil = 0;

function text(element: HTMLElement, value: string): void {
  if (element.textContent !== value) element.textContent = value;
}

function setTextLines(element: HTMLElement, lines: string[]): void {
  element.replaceChildren();
  lines.forEach((line, index) => {
    element.append(document.createTextNode(line));
    if (index < lines.length - 1) element.append(document.createElement("br"));
  });
}

function clearInputs(): void {
  held.clear();
}

function startGame(): void {
  clearInputs();
  game.start();
  clearMessage = null;
  lastFrame = performance.now();
  overlay.hidden = true;
  render();
}

function showOverlay(): void {
  overlay.hidden = false;
  switch (game.status) {
    case "ready":
      overlayEyebrow.textContent = "THE CLASSIC, REIMAGINED";
      overlayTitle.textContent = "Find your flow.";
      setTextLines(overlayMessage, ["Clear lines. Chase combos.", "Don't let the stack win."]);
      actionButton.replaceChildren(document.createTextNode("Start game "), arrow());
      overlayHint.textContent = "or press Enter";
      break;
    case "paused":
      overlayEyebrow.textContent = "TAKE A BREATHER";
      overlayTitle.textContent = "Paused.";
      setTextLines(overlayMessage, ["Your stack isn't going anywhere.", "Ready when you are."]);
      actionButton.replaceChildren(document.createTextNode("Resume "), arrow());
      overlayHint.textContent = "or press Esc";
      break;
    case "over":
      overlayEyebrow.textContent = "THAT'S A WRAP";
      overlayTitle.textContent = "Nice run.";
      setTextLines(overlayMessage, [
        `${game.score.toLocaleString()} points · ${game.lines} lines`,
        `Level ${game.level} · ${game.lines > 0 && game.combo > 0 ? `${game.combo}× combo` : "One more round?"}`,
      ]);
      actionButton.replaceChildren(document.createTextNode("Play again "), arrow());
      overlayHint.textContent = "or press R";
      break;
    default:
      overlay.hidden = true;
  }
}

function arrow(): HTMLSpanElement {
  const span = document.createElement("span");
  span.setAttribute("aria-hidden", "true");
  span.textContent = "→";
  return span;
}

function updateStats(): void {
  text(scoreEl, game.score.toLocaleString());
  text(levelEl, String(game.level).padStart(2, "0"));
  text(linesEl, String(game.lines));
  const progressLines = game.lines % 10;
  text(progressText, `${progressLines} / 10`);
  progress.style.width = `${progressLines * 10}%`;
  const labels = { ready: "Ready to play", playing: "In the zone", paused: "Paused", over: "Game over" } as const;
  text(statusEl, labels[game.status]);
  statusDot.dataset.state = game.status;
}

function announceClear(): void {
  if (!game.lastClear || game.lastClear.lines === 0) return;
  const { kind, lines, points, backToBack, perfectClear } = game.lastClear;
  let name = ["", "SINGLE", "DOUBLE", "TRIPLE", "TETRIS"][lines] ?? "CLEAR";
  if (kind.startsWith("tspin")) name = `${kind.includes("mini") ? "MINI T-SPIN" : "T-SPIN"} ${name}`;
  const extras = [backToBack ? "B2B" : "", perfectClear ? "PERFECT CLEAR" : ""].filter(Boolean);
  clearMessage = [name, ...extras, `+${points.toLocaleString()}`].join(" · ");
  clearMessageUntil = performance.now() + 1100;
}

function render(): void {
  updateStats();
  drawBoard(boardCtx, game, 300, 600, {
    clearMessage: performance.now() < clearMessageUntil ? clearMessage : null,
  });
  drawHold(holdCtx, game.hold, game.canHold);
  drawNext(nextCtx, game.next);
}

function perform(action: HeldAction | "rotate" | "rotate-back" | "drop" | "hold"): void {
  if (game.status !== "playing") return;
  switch (action) {
    case "left": game.move(-1); break;
    case "right": game.move(1); break;
    case "down": game.softDrop(); break;
    case "rotate": game.rotate(1); break;
    case "rotate-back": game.rotate(-1); break;
    case "drop":
      game.hardDrop();
      announceClear();
      break;
    case "hold": game.holdPiece(); break;
  }
  if (game.isOver()) {
    clearInputs();
    showOverlay();
  }
}

function beginRepeat(action: HeldAction): void {
  perform(action);
  held.set(action, { action, elapsed: 0, repeating: false });
}

function updateRepeats(delta: number): void {
  for (const state of held.values()) {
    state.elapsed += delta;
    const threshold = state.repeating ? ARR_MS : DAS_MS;
    while (state.elapsed >= threshold) {
      state.elapsed -= threshold;
      state.repeating = true;
      perform(state.action);
      if (game.status !== "playing") return;
    }
  }
}

function frame(now: number): void {
  const delta = Math.min(100, now - lastFrame);
  lastFrame = now;
  if (game.status === "playing") {
    updateRepeats(delta);
    game.tick(delta);
    if (game.isOver()) {
      clearInputs();
      showOverlay();
    }
  }
  render();
  requestAnimationFrame(frame);
}

const keyActions: Record<string, HeldAction | "rotate" | "rotate-back" | "drop" | "hold"> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowDown: "down",
  ArrowUp: "rotate",
  KeyX: "rotate",
  KeyZ: "rotate-back",
  ControlLeft: "rotate-back",
  Space: "drop",
  KeyC: "hold",
};

document.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLButtonElement && (event.code === "Space" || event.code === "Enter")) return;
  if (event.code === "Enter" && game.status !== "playing") {
    event.preventDefault();
    if (game.status === "paused") {
      game.resume();
      overlay.hidden = true;
    } else startGame();
    return;
  }
  if (event.code === "KeyR" && game.status === "over") {
    event.preventDefault();
    startGame();
    return;
  }
  if (event.code === "Escape") {
    event.preventDefault();
    game.togglePause();
    clearInputs();
    showOverlay();
    return;
  }
  const action = keyActions[event.code];
  if (!action) return;
  event.preventDefault();
  if (game.status !== "playing" || event.repeat) return;
  if (action === "left" || action === "right" || action === "down") beginRepeat(action);
  else perform(action);
});

document.addEventListener("keyup", (event) => {
  const action = keyActions[event.code];
  if (action === "left" || action === "right" || action === "down") held.delete(action);
});

window.addEventListener("blur", clearInputs);
document.addEventListener("visibilitychange", () => {
  clearInputs();
  if (document.hidden && game.pause()) showOverlay();
});

actionButton.addEventListener("click", () => {
  if (game.status === "paused") {
    game.resume();
    overlay.hidden = true;
  } else startGame();
});

const touchActions: Record<string, HeldAction | "rotate" | "drop" | "hold"> = {
  left: "left",
  right: "right",
  down: "down",
  rotate: "rotate",
  drop: "drop",
  hold: "hold",
};
document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = touchActions[button.dataset.action ?? ""];
    if (action) perform(action);
  });
});

showOverlay();
render();
requestAnimationFrame(frame);
