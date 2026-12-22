import { Game, NEXT_COUNT } from "./game.js";
import { Input } from "./input.js";
import { Renderer } from "./renderer.js";

/** Longest time step, so a stalled tab does not make pieces jump. */
const MAX_STEP = 100;

const element = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const game = new Game();
const input = new Input(game, window);
const renderer = new Renderer(
  { board: element("board"), hold: element("hold"), next: element("next") },
  NEXT_COUNT,
);

const hud = {
  score: element("score"),
  level: element("level"),
  lines: element("lines"),
  message: element("message"),
  overlay: element("overlay"),
  title: element("overlay-title"),
  hint: element("overlay-hint"),
};

function draw(): void {
  renderer.draw(game);
  hud.score.textContent = String(game.score);
  hud.level.textContent = String(game.level);
  hud.lines.textContent = String(game.lines);
  hud.message.textContent = game.message;
  hud.overlay.hidden = game.phase === "playing";
  hud.title.textContent = game.phase === "over" ? "Game over" : "Paused";
  hud.hint.textContent = game.phase === "over" ? "Press R to restart" : "Press P to resume";
}

let previous = performance.now();
let drawn = -1;

function frame(now: number): void {
  const elapsed = Math.min(Math.max(now - previous, 0), MAX_STEP);
  previous = now;
  input.update(elapsed);
  game.update(elapsed);
  if (game.revision !== drawn) {
    drawn = game.revision;
    draw();
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
