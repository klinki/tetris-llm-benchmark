import { Game } from "./game.js";
import { Hud } from "./hud.js";
import { Keyboard } from "./keyboard.js";
import { Renderer } from "./renderer.js";

/** Longest time step, so that a stalled frame does not skip gameplay. */
const MAX_FRAME_MS = 100;

const game = new Game();
const keyboard = new Keyboard(game);
const renderer = new Renderer(canvas("matrix"), canvas("hold"), canvas("next"));
const hud = new Hud();

let previousTime: number | null = null;
let drawnRevision = -1;

function frame(time: number): void {
  const elapsed = Math.min(time - (previousTime ?? time), MAX_FRAME_MS);
  previousTime = time;

  keyboard.update(elapsed);
  game.update(elapsed);

  if (game.revision !== drawnRevision) {
    drawnRevision = game.revision;
    renderer.render(game);
    hud.render(game);
  }
  requestAnimationFrame(frame);
}

function canvas(id: string): HTMLCanvasElement {
  return document.getElementById(id) as HTMLCanvasElement;
}

window.addEventListener("blur", () => game.pause());
window.addEventListener("resize", () => {
  renderer.resize();
  renderer.render(game);
});

requestAnimationFrame(frame);
