import type { Game } from './game.js';

const CONTROLLED_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space',
  'KeyX', 'KeyZ', 'KeyC', 'KeyR', 'ControlLeft',
]);

export class InputController {
  private readonly pressed = new Map<string, number>();
  private lastHorizontal = 'ArrowLeft';

  constructor(private readonly game: Game) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  update(deltaMs: number): void {
    for (const [code, wait] of this.pressed) {
      let nextWait = wait - deltaMs;
      const interval = code === 'ArrowDown' ? 35 : 40;
      while (nextWait <= 0) {
        if (code === 'ArrowDown') this.game.softDrop();
        else if (code === this.lastHorizontal) {
          this.game.moveHorizontal(code === 'ArrowLeft' ? -1 : 1);
        }
        nextWait += interval;
      }
      this.pressed.set(code, nextWait);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!CONTROLLED_KEYS.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;

    switch (event.code) {
      case 'ArrowLeft':
      case 'ArrowRight':
        this.lastHorizontal = event.code;
        this.pressed.set(event.code, 150);
        this.game.moveHorizontal(event.code === 'ArrowLeft' ? -1 : 1);
        break;
      case 'ArrowDown':
        this.pressed.set(event.code, 35);
        this.game.softDrop();
        break;
      case 'ArrowUp':
      case 'KeyX':
        this.game.rotate(1);
        break;
      case 'KeyZ':
      case 'ControlLeft':
        this.game.rotate(-1);
        break;
      case 'Space':
        this.game.hardDrop();
        break;
      case 'KeyC':
        this.game.holdPiece();
        break;
      case 'KeyR':
        if (this.game.gameOver) this.game.restart();
        break;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };

  private readonly onBlur = (): void => {
    this.pressed.clear();
  };
}
