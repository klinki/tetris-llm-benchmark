import { TetrisGame } from './engine.js';
import { Renderer } from './renderer.js';

function required<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const game = new TetrisGame({
  onClear: (_rows, count) => {
    const messages = ['', 'Single', 'Double', 'Triple', 'Tetris!'];
    renderer.showToast(messages[count] ?? `${count} lines`);
  },
  onLevelUp: level => renderer.showToast(`Level ${level}`),
  onGameOver: () => renderer.showToast('Game over'),
});

const renderer = new Renderer(
  required<HTMLCanvasElement>('#board'),
  ['#next-1', '#next-2', '#next-3', '#next-4', '#next-5'].map(s => required(s)),
  required('#hold'),
  {
    score: required('#score'), lines: required('#lines'), level: required('#level'),
  },
  required('#overlay'), required('#toast'),
);

const restartButton = required<HTMLButtonElement>('#restart');
const pauseButton = required<HTMLButtonElement>('#pause');

function restart(): void {
  game.restart();
  renderer.showToast('New game');
}

restartButton.addEventListener('click', restart);
required('#overlay-restart').addEventListener('click', restart);
pauseButton.addEventListener('click', () => game.togglePause());
required('#overlay-resume').addEventListener('click', () => game.togglePause());

const handledKeys = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'x', 'X', 'z', 'Z',
  'c', 'C', 'r', 'R', 'p', 'P', 'Escape', 'Control',
]);

window.addEventListener('keydown', event => {
  if (handledKeys.has(event.key)) event.preventDefault();
  if (event.repeat && !['ArrowDown'].includes(event.key)) return;
  switch (event.key) {
    case 'ArrowLeft': game.move(-1); break;
    case 'ArrowRight': game.move(1); break;
    case 'ArrowUp': case 'x': case 'X': game.rotate(1); break;
    case 'z': case 'Z': case 'Control': game.rotate(-1); break;
    case 'ArrowDown': game.softDrop(); break;
    case ' ': game.hardDrop(); break;
    case 'c': case 'C': game.holdPiece(); break;
    case 'r': case 'R': restart(); break;
    case 'p': case 'P': case 'Escape': game.togglePause(); break;
  }
});

// Touch-friendly controls, using the same engine methods as the keyboard.
document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    const actions: Record<string, () => void> = {
      left: () => game.move(-1), right: () => game.move(1),
      down: () => game.softDrop(), rotate: () => game.rotate(1),
      drop: () => game.hardDrop(), hold: () => game.holdPiece(),
    };
    actions[button.dataset.action!]?.();
  });
});

window.addEventListener('resize', () => renderer.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.status === 'playing') game.togglePause();
});

let previous = performance.now();
function frame(now: number): void {
  const elapsed = now - previous;
  previous = now;
  game.update(elapsed);
  renderer.draw(game);
  requestAnimationFrame(frame);
}
renderer.draw(game);
requestAnimationFrame(frame);
