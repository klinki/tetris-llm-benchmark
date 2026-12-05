import { Game, type GameEvent } from './game.js';
import { KeyboardInput } from './input.js';
import { Renderer } from './renderer.js';

/** Long frames (a background tab, a breakpoint) must not fast-forward the game. */
const MAX_FRAME_MS = 100;

const LINE_NAMES = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id} element`);
  return found as T;
}

function setText(target: HTMLElement, text: string): void {
  if (target.textContent !== text) target.textContent = text;
}

const game = new Game();
const input = new KeyboardInput(game);
const renderer = new Renderer(element('board'), element('hold'), element('next'));

const scoreLabel = element('score');
const levelLabel = element('level');
const linesLabel = element('lines');
const chainLabel = element('chain');
const toast = element('toast');
const overlay = element('overlay');
const overlayTitle = element('overlay-title');
const overlayHint = element('overlay-hint');

function describeClear(event: Extract<GameEvent, { type: 'clear' }>): string {
  const parts: string[] = [];
  if (event.tSpin === 'full') parts.push('T-SPIN');
  if (event.tSpin === 'mini') parts.push('T-SPIN MINI');
  parts.push(LINE_NAMES[event.lines] ?? '');
  if (event.backToBackBonus) parts.push('BACK-TO-BACK');
  if (event.combo > 0) parts.push(`${event.combo} COMBO`);
  if (event.perfectClear) parts.push('PERFECT CLEAR');
  return parts.join(' ');
}

function showToast(text: string): void {
  toast.textContent = text;
  for (const animation of toast.getAnimations()) animation.cancel();
  toast.animate(
    [
      { opacity: 0, transform: 'translateY(10px) scale(0.9)' },
      { opacity: 1, transform: 'none', offset: 0.15 },
      { opacity: 1, transform: 'none', offset: 0.7 },
      { opacity: 0, transform: 'translateY(-10px)' },
    ],
    { duration: 1100, easing: 'ease-out' },
  );
}

game.on((event) => {
  if (event.type === 'clear') showToast(describeClear(event));
  else if (event.type === 'levelUp') showToast(`LEVEL ${event.level}`);
});

function updateHud(): void {
  setText(scoreLabel, game.score.toLocaleString('en-US'));
  setText(levelLabel, String(game.level));
  setText(linesLabel, String(game.lines));

  const chain: string[] = [];
  if (game.backToBack) chain.push('BACK-TO-BACK');
  if (game.combo > 0) chain.push(`${game.combo} COMBO`);
  setText(chainLabel, chain.join(' · '));

  if (game.status === 'over') {
    setText(overlayTitle, 'GAME OVER');
    setText(overlayHint, `Score ${game.score.toLocaleString('en-US')} — press R to restart`);
  } else if (game.status === 'paused') {
    setText(overlayTitle, 'PAUSED');
    setText(overlayHint, 'Press P to resume');
  }
  const visible = game.status === 'over' || game.status === 'paused';
  if (overlay.hidden === visible) overlay.hidden = !visible;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.pause();
});

let previousTime = performance.now();

function frame(now: number): void {
  const dtMs = Math.min(now - previousTime, MAX_FRAME_MS);
  previousTime = now;

  input.update(dtMs);
  game.update(dtMs);
  renderer.draw(game);
  updateHud();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
