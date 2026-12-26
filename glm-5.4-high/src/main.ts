import { Game } from './game/game.js';
import { Input, type Control } from './input.js';
import { Renderer } from './render/renderer.js';

const canvas = document.getElementById('game');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Canvas element #game not found');

const game = new Game();
const renderer = new Renderer(canvas);
const input = new Input(window, (control, isDown) => handleControl(game, control, isDown));
window.addEventListener('resize', () => renderer.resize());

function handleControl(game: Game, control: Control, isDown: boolean): void {
  if (!isDown) {
    if (control === 'softDrop') game.stopSoftDrop();
    return;
  }
  switch (control) {
    case 'left':
      game.move(-1);
      break;
    case 'right':
      game.move(1);
      break;
    case 'rotateCW':
      game.rotate(1);
      break;
    case 'rotateCCW':
      game.rotate(-1);
      break;
    case 'softDrop':
      game.startSoftDrop();
      break;
    case 'hardDrop':
      game.hardDrop();
      break;
    case 'hold':
      game.holdPiece();
      break;
    case 'restart':
      game.restart();
      break;
  }
}

let lastTime = performance.now();
function frame(now: number): void {
  input.update(now);
  // Clamp long pauses (e.g. a background tab) so pieces do not teleport on return.
  game.update(Math.min(now - lastTime, 100));
  lastTime = now;
  renderer.render(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
