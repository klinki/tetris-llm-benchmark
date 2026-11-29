import { TetrisGame } from './game.js';
import { InputController } from './input.js';
import { GameRenderer } from './renderer.js';

function getElement<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required DOM element #${id}`);
  }
  return el as T;
}

function bootstrap(): void {
  const game = new TetrisGame();
  const input = new InputController(game);

  const overlayButtonEl = getElement<HTMLButtonElement>('overlay-button');
  const renderer = new GameRenderer({
    boardCanvas: getElement<HTMLCanvasElement>('board-canvas'),
    holdCanvas: getElement<HTMLCanvasElement>('hold-canvas'),
    nextCanvas: getElement<HTMLCanvasElement>('next-canvas'),
    scoreEl: getElement<HTMLElement>('score-value'),
    levelEl: getElement<HTMLElement>('level-value'),
    linesEl: getElement<HTMLElement>('lines-value'),
    calloutEl: getElement<HTMLElement>('callout'),
    overlayEl: getElement<HTMLElement>('board-overlay'),
    overlayTitleEl: getElement<HTMLElement>('overlay-title'),
    overlaySubtitleEl: getElement<HTMLElement>('overlay-subtitle'),
    overlayButtonEl,
  });

  overlayButtonEl.addEventListener('click', () => {
    if (game.gameOver) {
      game.reset();
    } else if (game.paused) {
      game.togglePause();
    }
    overlayButtonEl.blur();
  });

  input.attach();

  let lastTimestamp = performance.now();

  const frame = (now: number): void => {
    // Cap frame delta so tab-switching never causes huge multi-second jumps.
    const deltaMs = Math.min(100, Math.max(0, now - lastTimestamp));
    lastTimestamp = now;

    input.update(deltaMs);
    game.tick(deltaMs);
    renderer.render(game, deltaMs);

    requestAnimationFrame(frame);
  };

  renderer.render(game, 0);
  requestAnimationFrame(frame);
}

bootstrap();
