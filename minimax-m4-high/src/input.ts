import { ARR_MS, DAS_MS } from './constants.js';
import type { Game } from './game.js';

type Action =
  | 'left'
  | 'right'
  | 'softDrop'
  | 'rotateClockwise'
  | 'rotateCounterClockwise'
  | 'hardDrop'
  | 'hold'
  | 'pause'
  | 'restart';

/** Key bindings from the README, keyed by physical key so layouts do not matter. */
const KEY_ACTIONS: Record<string, Action> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowDown: 'softDrop',
  ArrowUp: 'rotateClockwise',
  KeyX: 'rotateClockwise',
  KeyZ: 'rotateCounterClockwise',
  ControlLeft: 'rotateCounterClockwise',
  Space: 'hardDrop',
  KeyC: 'hold',
  KeyP: 'pause',
  Escape: 'pause',
  KeyR: 'restart',
};

/**
 * Translates keyboard input into game actions. Held left/right keys repeat
 * with delayed auto shift (DAS) and an auto repeat rate (ARR).
 */
export class KeyboardInput {
  private leftHeld = false;
  private rightHeld = false;
  private direction: -1 | 0 | 1 = 0;
  private repeatTimer = 0;

  constructor(private readonly game: Game) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.releaseAll);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.releaseAll);
  }

  /** Applies auto repeat for a held direction; call once per frame. */
  update(dtMs: number): void {
    if (this.direction === 0) return;
    this.repeatTimer += dtMs;
    while (this.repeatTimer >= DAS_MS) {
      this.repeatTimer -= ARR_MS;
      this.game.move(this.direction);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    // Leave browser shortcuts alone; left ctrl is a game key, so it is exempt.
    if (event.code !== 'ControlLeft' && (event.ctrlKey || event.metaKey || event.altKey)) return;
    event.preventDefault();
    if (event.repeat) return;

    switch (action) {
      case 'left':
        this.leftHeld = true;
        this.press(-1);
        break;
      case 'right':
        this.rightHeld = true;
        this.press(1);
        break;
      case 'softDrop':
        this.game.softDropping = true;
        break;
      case 'rotateClockwise':
        this.game.rotateClockwise();
        break;
      case 'rotateCounterClockwise':
        this.game.rotateCounterClockwise();
        break;
      case 'hardDrop':
        this.game.hardDrop();
        break;
      case 'hold':
        this.game.holdPiece();
        break;
      case 'pause':
        this.game.togglePause();
        break;
      case 'restart':
        if (this.game.status === 'over') this.game.restart();
        break;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    switch (event.code) {
      case 'ArrowLeft':
        this.leftHeld = false;
        this.release(-1);
        break;
      case 'ArrowRight':
        this.rightHeld = false;
        this.release(1);
        break;
      case 'ArrowDown':
        this.game.softDropping = false;
        break;
    }
  };

  private readonly releaseAll = (): void => {
    this.leftHeld = false;
    this.rightHeld = false;
    this.direction = 0;
    this.repeatTimer = 0;
    this.game.softDropping = false;
  };

  private press(direction: -1 | 1): void {
    this.direction = direction;
    this.repeatTimer = 0;
    this.game.move(direction);
  }

  /** Letting go of the active key hands over to the other one, if still held. */
  private release(direction: -1 | 1): void {
    if (this.direction !== direction) return;
    const other: -1 | 1 = direction === -1 ? 1 : -1;
    this.direction = (direction === -1 ? this.rightHeld : this.leftHeld) ? other : 0;
    this.repeatTimer = 0;
  }
}
