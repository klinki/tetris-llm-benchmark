import { ARR, DAS } from './config.js';

export type Action =
  | 'left'
  | 'right'
  | 'softDrop'
  | 'hardDrop'
  | 'rotateCw'
  | 'rotateCcw'
  | 'hold'
  | 'restart'
  | 'pause';

/** Letters are matched by the character typed, so they follow the keyboard layout. */
const LETTER_BINDINGS: Record<string, Action> = {
  x: 'rotateCw',
  z: 'rotateCcw',
  c: 'hold',
  r: 'restart',
  p: 'pause',
};

/** Other keys, and letters on non-Latin layouts, are matched by physical position. */
const CODE_BINDINGS: Record<string, Action> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowDown: 'softDrop',
  ArrowUp: 'rotateCw',
  Space: 'hardDrop',
  ControlLeft: 'rotateCcw',
  Escape: 'pause',
  KeyX: 'rotateCw',
  KeyZ: 'rotateCcw',
  KeyC: 'hold',
  KeyR: 'restart',
  KeyP: 'pause',
};

function actionFor(event: KeyboardEvent): Action | undefined {
  // Leave browser shortcuts such as Cmd+R or Ctrl+C alone.
  if (event.metaKey || event.altKey) return undefined;
  if (event.ctrlKey && event.code.startsWith('Key')) return undefined;
  return LETTER_BINDINGS[event.key.toLowerCase()] ?? CODE_BINDINGS[event.code];
}

/**
 * Turns key events into actions. Left/right repeat with our own DAS/ARR timing
 * rather than the operating system's key repeat.
 */
export class Input {
  /** Physical keys currently down, with the action each one triggered. */
  private readonly held = new Map<string, Action>();
  private direction: 'left' | 'right' | null = null;
  private repeatTimer = 0;

  constructor(private readonly onAction: (action: Action) => void) {}

  attach(target: Window): void {
    target.addEventListener('keydown', (event) => {
      const action = actionFor(event);
      if (!action) return;
      event.preventDefault();
      if (event.repeat) return;
      this.press(event.code, action);
    });
    target.addEventListener('keyup', (event) => this.release(event.code));
  }

  isHeld(action: Action): boolean {
    for (const held of this.held.values()) {
      if (held === action) return true;
    }
    return false;
  }

  press(code: string, action: Action): void {
    this.held.set(code, action);
    if (action === 'left' || action === 'right') this.startDirection(action);
    this.onAction(action);
  }

  release(code: string): void {
    const action = this.held.get(code);
    this.held.delete(code);
    if (action !== this.direction) return;

    // Fall back to the opposite direction if it is still down.
    const other = action === 'left' ? 'right' : 'left';
    if (this.isHeld(other)) this.startDirection(other);
    else this.direction = null;
  }

  /** Forgets all keys, for when the window loses focus and misses their release. */
  reset(): void {
    this.held.clear();
    this.direction = null;
  }

  update(elapsed: number): void {
    if (!this.direction) return;
    this.repeatTimer -= elapsed;
    while (this.repeatTimer <= 0) {
      this.onAction(this.direction);
      this.repeatTimer += ARR;
    }
  }

  private startDirection(direction: 'left' | 'right'): void {
    this.direction = direction;
    this.repeatTimer = DAS;
  }
}
