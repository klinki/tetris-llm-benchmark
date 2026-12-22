import type { Game } from './game.js';

/** Delay before a held direction starts repeating, and the time between repeats. */
const AUTO_REPEAT_DELAY = 167;
const AUTO_REPEAT_INTERVAL = 33;

type Direction = 1 | -1;

const DIRECTIONS: Readonly<Record<string, Direction>> = { ArrowLeft: -1, ArrowRight: 1 };

/** Translates keyboard events into game actions. */
export class Input {
  /** Held directions; the most recently pressed one is last and wins. */
  private directions: Direction[] = [];
  private repeatTimer = 0;

  private readonly actions: Readonly<Record<string, () => void>>;

  constructor(private readonly game: Game) {
    this.actions = {
      ArrowLeft: () => this.pressDirection(-1),
      ArrowRight: () => this.pressDirection(1),
      ArrowDown: () => game.setSoftDrop(true),
      ArrowUp: () => game.rotate(1),
      KeyX: () => game.rotate(1),
      KeyZ: () => game.rotate(-1),
      ControlLeft: () => game.rotate(-1),
      Space: () => game.hardDrop(),
      KeyC: () => game.hold(),
      KeyR: () => game.restart(),
      KeyP: () => game.togglePause(),
      Escape: () => game.togglePause(),
    };
  }

  attach(target: Window): void {
    target.addEventListener('keydown', (event) => this.onKeyDown(event));
    target.addEventListener('keyup', (event) => this.onKeyUp(event));
    target.addEventListener('blur', () => {
      this.releaseAll();
      this.game.pause();
    });
  }

  /** Repeats the held direction. */
  update(elapsed: number): void {
    const direction = this.directions.at(-1);
    if (direction === undefined) return;
    this.repeatTimer -= elapsed;
    while (this.repeatTimer <= 0) {
      this.game.move(direction);
      this.repeatTimer += AUTO_REPEAT_INTERVAL;
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    // Keep browser shortcuts. Ctrl is a game key, so only Ctrl+R (reload) is let through.
    if (event.metaKey || event.altKey || (event.ctrlKey && event.code === 'KeyR')) return;
    const action = this.actions[event.code];
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) action();
  }

  private onKeyUp(event: KeyboardEvent): void {
    const direction = DIRECTIONS[event.code];
    if (direction) this.releaseDirection(direction);
    else if (event.code === 'ArrowDown') this.game.setSoftDrop(false);
  }

  private pressDirection(direction: Direction): void {
    this.directions = [...this.directions.filter((held) => held !== direction), direction];
    this.repeatTimer = AUTO_REPEAT_DELAY;
    this.game.move(direction);
  }

  private releaseDirection(direction: Direction): void {
    const wasActive = this.directions.at(-1) === direction;
    this.directions = this.directions.filter((held) => held !== direction);
    if (wasActive) this.repeatTimer = AUTO_REPEAT_DELAY;
  }

  private releaseAll(): void {
    this.directions = [];
    this.game.setSoftDrop(false);
  }
}
