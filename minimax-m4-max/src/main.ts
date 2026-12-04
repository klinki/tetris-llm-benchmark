import { Game } from "./game.js";
import { Input } from "./input.js";
import { Renderer } from "./renderer.js";

/** Space kept under the canvas for the controls hint. */
const FOOTER_HEIGHT = 64;

/** Longest step handed to the game, so returning to the tab does not fast-forward it. */
const MAX_FRAME_MS = 100;

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (!canvas) throw new Error("The page is missing its #game canvas");

const game = new Game();
const renderer = new Renderer(canvas);
const input = new Input(game);
game.onClear = (report) => renderer.announce(report);

const resize = (): void => renderer.resize(window.innerWidth, window.innerHeight - FOOTER_HEIGHT);
window.addEventListener("resize", resize);
resize();

let previous = performance.now();
const frame = (now: number): void => {
  const elapsed = Math.min(now - previous, MAX_FRAME_MS);
  previous = now;
  input.update(elapsed);
  game.update(elapsed);
  renderer.draw(game, elapsed);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
