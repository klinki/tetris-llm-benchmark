import { Game } from "./game.js";
import { Input } from "./input.js";
import { Renderer } from "./renderer.js";
import { softDropIntervalMs } from "./scoring.js";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (!canvas) throw new Error("Canvas element #game not found");

const game = new Game();
const renderer = new Renderer(canvas);
const input = new Input(
  {
    moveLeft: () => game.moveLeft(),
    moveRight: () => game.moveRight(),
    rotateCW: () => game.rotate(1),
    rotateCCW: () => game.rotate(-1),
    softDrop: () => game.softDrop(),
    hardDrop: () => game.hardDrop(),
    hold: () => game.holdPiece(),
    restart: () => {
      if (game.state === "gameover") game.reset();
    },
  },
  () => softDropIntervalMs(game.level),
);

window.addEventListener("resize", () => renderer.resize());
renderer.resize();
input.attach(window);

let last = performance.now();

function frame(now: number): void {
  // Clamp dt so a background tab or a slow frame cannot dump many seconds of gravity at once.
  const dt = Math.min(now - last, 100);
  last = now;

  if (game.state === "playing") {
    input.update(dt);
    game.update(dt);
  }
  renderer.render(game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
