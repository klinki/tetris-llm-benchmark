import { ARR, DAS } from './constants.js';

export interface Controls {
  move(dx: number): void;
  rotate(direction: 1 | -1): void;
  hardDrop(): void;
  hold(): void;
  restart(): void;
  togglePause(): void;
}

const HANDLED_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
  'ArrowUp',
  'Space',
  'KeyX',
  'KeyZ',
  'ControlLeft',
  'KeyC',
  'KeyR',
  'KeyP',
]);

/** Turns keyboard events into game actions, with auto repeat for held keys. */
export class Input {
  private left = false;
  private right = false;
  private down = false;
  /** Direction currently repeating: -1, 0 or 1. */
  private direction = 0;
  private repeatTimer = 0;

  constructor(private readonly controls: Controls) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
  }

  /** Applies auto repeat for the direction keys. Call once per frame. */
  update(dt: number): void {
    const wanted = this.left && !this.right ? -1 : this.right && !this.left ? 1 : 0;
    if (wanted !== this.direction) {
      this.direction = wanted;
      this.repeatTimer = DAS;
      return;
    }
    if (this.direction === 0) return;

    this.repeatTimer -= dt;
    while (this.repeatTimer <= 0) {
      this.repeatTimer += ARR;
      this.controls.move(this.direction);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!HANDLED_KEYS.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;

    switch (event.code) {
      case 'ArrowLeft':
        this.left = true;
        this.controls.move(-1);
        break;
      case 'ArrowRight':
        this.right = true;
        this.controls.move(1);
        break;
      case 'ArrowDown':
        this.down = true;
        break;
      case 'ArrowUp':
      case 'KeyX':
        this.controls.rotate(1);
        break;
      case 'KeyZ':
      case 'ControlLeft':
        this.controls.rotate(-1);
        break;
      case 'Space':
        this.controls.hardDrop();
        break;
      case 'KeyC':
        this.controls.hold();
        break;
      case 'KeyR':
        this.controls.restart();
        break;
      case 'KeyP':
        this.controls.togglePause();
        break;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    switch (event.code) {
      case 'ArrowLeft':
        this.left = false;
        break;
      case 'ArrowRight':
        this.right = false;
        break;
      case 'ArrowDown':
        this.down = false;
        break;
    }
  };

  private readonly releaseAll = (): void => {
    this.left = false;
    this.right = false;
    this.down = false;
  };

  /** True while the down key is held, which drives the soft drop. */
  get softDropping(): boolean {
    return this.down;
  }
}
