/** Keyboard handling, including auto-repeat (DAS/ARR) independent of the OS key repeat. */
import type { Game } from './game.js';

const AUTO_SHIFT_DELAY = 170;
const AUTO_REPEAT_INTERVAL = 50;

type Direction = -1 | 1;

const DIRECTIONS: Record<string, Direction> = { ArrowLeft: -1, ArrowRight: 1 };
const GAME_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'ControlLeft',
  'KeyX', 'KeyZ', 'KeyC', 'KeyR', 'KeyP', 'Escape',
]);

export class Input {
  /** Held direction keys, most recent last. */
  private directions: Direction[] = [];
  private repeatTimer = 0;
  private softDrop = false;

  constructor(private readonly game: () => Game, private readonly restart: () => void) {}

  attach(target: Window): void {
    target.addEventListener('keydown', (event) => this.keyDown(event));
    target.addEventListener('keyup', (event) => this.keyUp(event.code));
    target.addEventListener('blur', () => {
      this.reset();
      if (this.game().status === 'playing') this.game().togglePause();
    });
  }

  update(elapsed: number): void {
    const game = this.game();
    game.setSoftDrop(this.softDrop);
    const direction = this.directions.at(-1);
    if (direction === undefined) return;
    this.repeatTimer -= elapsed;
    while (this.repeatTimer <= 0) {
      this.repeatTimer += AUTO_REPEAT_INTERVAL;
      game.move(direction);
    }
  }

  private reset(): void {
    this.directions = [];
    this.softDrop = false;
  }

  private keyDown(event: KeyboardEvent): void {
    const { code } = event;
    // Leave browser shortcuts alone. Left Ctrl itself is a game key.
    if (!GAME_KEYS.has(code) || event.metaKey || event.altKey) return;
    if (event.ctrlKey && (code === 'KeyR' || code === 'KeyC')) return;
    event.preventDefault();
    if (event.repeat) return;

    const game = this.game();
    const direction = DIRECTIONS[code];
    if (direction !== undefined) {
      this.directions.push(direction);
      this.repeatTimer = AUTO_SHIFT_DELAY;
      game.move(direction);
      return;
    }

    switch (code) {
      case 'ArrowDown': this.softDrop = true; break;
      case 'ArrowUp':
      case 'KeyX': game.rotate(1); break;
      case 'KeyZ':
      case 'ControlLeft': game.rotate(-1); break;
      case 'Space': game.hardDrop(); break;
      case 'KeyC': game.hold(); break;
      case 'KeyP':
      case 'Escape': game.togglePause(); break;
      case 'KeyR': if (game.status === 'over') this.restart(); break;
    }
  }

  private keyUp(code: string): void {
    if (code === 'ArrowDown') this.softDrop = false;
    const direction = DIRECTIONS[code];
    if (direction === undefined) return;
    const wasCurrent = this.directions.at(-1) === direction;
    this.directions = this.directions.filter((held) => held !== direction);
    if (wasCurrent) this.repeatTimer = AUTO_SHIFT_DELAY;
  }
}
