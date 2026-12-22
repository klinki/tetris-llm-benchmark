import type { Game } from './game.js';

/** Delay before a held direction starts repeating. */
export const DAS_MS = 170;
/** Time between repeats after that. */
export const ARR_MS = 50;

type Action =
  | 'left'
  | 'right'
  | 'softDrop'
  | 'hardDrop'
  | 'rotateCw'
  | 'rotateCcw'
  | 'hold'
  | 'restart'
  | 'pause';

const BINDINGS: Readonly<Record<string, Action>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowDown: 'softDrop',
  Space: 'hardDrop',
  ArrowUp: 'rotateCw',
  KeyX: 'rotateCw',
  KeyZ: 'rotateCcw',
  ControlLeft: 'rotateCcw',
  KeyC: 'hold',
  KeyR: 'restart',
  KeyP: 'pause',
  Escape: 'pause',
};

/**
 * Matches the key's position first, then its printed letter, so that "Z" also
 * works on layouts such as QWERTZ where it sits elsewhere.
 */
function actionFor(event: KeyboardEvent): Action | undefined {
  return BINDINGS[event.code] ?? BINDINGS[`Key${event.key.toUpperCase()}`];
}

/** Turns key events into game actions, with its own auto-repeat for movement. */
export class Keyboard {
  /** Held directions, the most recently pressed last. */
  private directions: (-1 | 1)[] = [];
  private repeatTimer = 0;

  constructor(
    private readonly game: Game,
    target: EventTarget,
  ) {
    target.addEventListener('keydown', (event) => this.keyDown(event as KeyboardEvent));
    target.addEventListener('keyup', (event) => this.keyUp(event as KeyboardEvent));
    target.addEventListener('blur', () => this.focusLost());
  }

  /** Repeats a held direction; call once per frame. */
  update(dt: number): void {
    const direction = this.directions.at(-1);
    if (direction === undefined) return;
    this.repeatTimer -= dt;
    while (this.repeatTimer <= 0) {
      this.game.shift(direction);
      this.repeatTimer += ARR_MS;
    }
  }

  private keyDown(event: KeyboardEvent): void {
    const action = actionFor(event);
    // Leave browser shortcuts such as Cmd+R and Ctrl+R alone.
    if (!action || event.metaKey || event.altKey || (event.ctrlKey && action === 'restart')) return;
    event.preventDefault();
    if (event.repeat) return; // Movement repeats on our timers, not the OS's.

    switch (action) {
      case 'left':
        this.press(-1);
        break;
      case 'right':
        this.press(1);
        break;
      case 'softDrop':
        this.game.softDrop = true;
        break;
      case 'hardDrop':
        this.game.hardDrop();
        break;
      case 'rotateCw':
        this.game.rotate(1);
        break;
      case 'rotateCcw':
        this.game.rotate(-1);
        break;
      case 'hold':
        this.game.hold();
        break;
      case 'restart':
        if (this.game.phase === 'over') this.game.reset();
        break;
      case 'pause':
        this.game.togglePause();
        break;
    }
  }

  private keyUp(event: KeyboardEvent): void {
    const action = actionFor(event);
    if (action === 'left') this.release(-1);
    else if (action === 'right') this.release(1);
    else if (action === 'softDrop') this.game.softDrop = false;
  }

  private press(direction: -1 | 1): void {
    this.directions = [...this.directions.filter((held) => held !== direction), direction];
    this.repeatTimer = DAS_MS;
    this.game.shift(direction);
  }

  private release(direction: -1 | 1): void {
    const wasActive = this.directions.at(-1) === direction;
    this.directions = this.directions.filter((held) => held !== direction);
    if (wasActive) this.repeatTimer = DAS_MS;
  }

  /** Key releases are not delivered to an unfocused window, so drop everything. */
  private focusLost(): void {
    this.directions = [];
    this.game.softDrop = false;
    this.game.pause();
  }
}
