import { Game } from "./game.js";
import { Input, type Action } from "./input.js";
import { Renderer } from "./renderer.js";

/** Longest step simulated at once, so a stalled tab does not skip ahead. */
const MAX_FRAME_MS = 100;

let game = new Game();
let paused = false;
let lastFrame = performance.now();

const renderer = new Renderer();
const input = new Input(window, handleAction);

function handleAction(action: Action): void {
  if (game.over) {
    if (action === "restart") game = new Game();
    return;
  }
  if (action === "pause") paused = !paused;
  if (paused) return;

  switch (action) {
    case "left":
      return game.move(-1);
    case "right":
      return game.move(1);
    case "rotateCw":
      return game.rotate(1);
    case "rotateCcw":
      return game.rotate(-1);
    case "hardDrop":
      return game.hardDrop();
    case "hold":
      return game.hold();
  }
}

function frame(now: number): void {
  const elapsed = Math.min(Math.max(now - lastFrame, 0), MAX_FRAME_MS);
  lastFrame = now;
  if (!paused) {
    input.update(elapsed);
    game.softDropping = input.softDropping;
    game.update(elapsed);
  }
  renderer.render(game, paused);
  requestAnimationFrame(frame);
}

window.addEventListener("blur", () => {
  if (!game.over) paused = true;
});

requestAnimationFrame(frame);
