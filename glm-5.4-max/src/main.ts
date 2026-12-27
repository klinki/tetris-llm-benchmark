import { Game } from "./game/game.js";
import { Input } from "./input.js";
import { Renderer } from "./render/renderer.js";

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`The page is missing #${id}.`);
  return found as T;
}

const game = new Game();
const renderer = new Renderer(
  element<HTMLCanvasElement>("board"),
  element<HTMLCanvasElement>("hold"),
  element<HTMLCanvasElement>("next"),
);
const input = new Input(game);
const score = element("score");
const level = element("level");
const lines = element("lines");

let previous = performance.now();

function frame(now: number): void {
  // Cap the step so that time spent in a background tab does not rush the game forward.
  const dt = Math.min((now - previous) / 1000, 0.1);
  previous = now;

  input.update(dt);
  game.update(dt);
  renderer.draw(game, dt);
  setText(score, game.score);
  setText(level, game.level);
  setText(lines, game.lines);
  requestAnimationFrame(frame);
}

function setText(element: HTMLElement, value: number): void {
  const text = String(value);
  if (element.textContent !== text) element.textContent = text;
}

requestAnimationFrame(frame);
