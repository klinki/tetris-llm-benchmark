import { Game } from "./game.js";
import { KeyboardInput } from "./input.js";
import { Renderer } from "./renderer.js";

/** Longest step simulated at once, so a stalled frame does not make pieces jump. */
const MAX_FRAME_MS = 100;

let game = new Game();
const renderer = new Renderer();
const input = new KeyboardInput({
  move: (dx) => game.move(dx),
  rotate: (direction) => game.rotate(direction),
  setSoftDrop: (enabled) => game.setSoftDrop(enabled),
  hardDrop: () => game.hardDrop(),
  hold: () => game.hold(),
  togglePause: () => game.togglePause(),
  restart: () => {
    if (game.phase === "over") game = new Game();
  },
});

window.addEventListener("blur", () => {
  if (game.phase === "playing") game.togglePause();
});

let previous = performance.now();

function frame(now: number): void {
  const elapsed = Math.min(now - previous, MAX_FRAME_MS);
  previous = now;
  input.update(elapsed);
  game.update(elapsed);
  renderer.render(game, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
