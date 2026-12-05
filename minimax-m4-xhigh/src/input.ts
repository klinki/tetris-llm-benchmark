import { ARR_MS, DAS_MS } from './constants.js';
import type { Tetris } from './game.js';

type Action =
  | 'left'
  | 'right'
  | 'rotateClockwise'
  | 'rotateCounterClockwise'
  | 'softDrop'
  | 'hardDrop'
  | 'hold'
  | 'restart'
  | 'pause';

/** Game keys by physical position, so the controls work on any keyboard layout. */
const ACTIONS: Readonly<Record<string, Action>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'rotateClockwise',
  KeyX: 'rotateClockwise',
  KeyZ: 'rotateCounterClockwise',
  ControlLeft: 'rotateCounterClockwise',
  ArrowDown: 'softDrop',
  Space: 'hardDrop',
  KeyC: 'hold',
  KeyR: 'restart',
  KeyP: 'pause',
};

/**
 * Turns keyboard events into game actions. Left and right repeat on their own
 * schedule (delayed auto-shift) rather than the keyboard's, so holding a key
 * moves the piece at a steady, predictable rate.
 */
export class Input {
  private readonly game: Tetris;
  /** Held directions, most recent last: a second key takes over, and releasing it hands back. */
  private readonly held: (-1 | 1)[] = [];
  private dasTimer = 0;
  private arrTimer = 0;

  constructor(game: Tetris) {
    this.game = game;
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.onKeyUp(event));
    window.addEventListener('blur', () => this.releaseAll());
  }

  /** Repeats a held left or right key once the auto-shift delay has passed. */
  update(dtMs: number): void {
    if (this.held.length === 0) return;

    const before = this.dasTimer;
    this.dasTimer += dtMs;
    if (this.dasTimer < DAS_MS) return;

    // Only the part of this step that falls after the delay counts towards repeating.
    this.arrTimer += this.dasTimer - Math.max(before, DAS_MS);
    while (this.arrTimer >= ARR_MS) {
      this.arrTimer -= ARR_MS;
      this.shift(this.held[this.held.length - 1]);
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = ACTIONS[event.code];
    if (action === undefined) return;
    // Arrows and space would otherwise scroll the page.
    event.preventDefault();
    // The browser's own key repeat is ignored: update() handles repeating.
    if (event.repeat) return;

    switch (action) {
      case 'left':
        this.press(-1);
        break;
      case 'right':
        this.press(1);
        break;
      case 'rotateClockwise':
        this.game.rotateClockwise();
        break;
      case 'rotateCounterClockwise':
        this.game.rotateCounterClockwise();
        break;
      case 'softDrop':
        this.game.setSoftDrop(true);
        break;
      case 'hardDrop':
        this.game.hardDrop();
        break;
      case 'hold':
        this.game.holdPiece();
        break;
      case 'restart':
        if (this.game.status === 'over') this.game.restart();
        break;
      case 'pause':
        this.game.togglePause();
        break;
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    switch (ACTIONS[event.code]) {
      case 'left':
        this.release(-1);
        break;
      case 'right':
        this.release(1);
        break;
      case 'softDrop':
        this.game.setSoftDrop(false);
        break;
      default:
        break;
    }
  }

  private press(direction: -1 | 1): void {
    if (this.held.includes(direction)) return;
    this.held.push(direction);
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.shift(direction);
  }

  private release(direction: -1 | 1): void {
    const index = this.held.indexOf(direction);
    if (index >= 0) this.held.splice(index, 1);
    this.dasTimer = 0;
    this.arrTimer = 0;
  }

  private releaseAll(): void {
    this.held.length = 0;
    this.game.setSoftDrop(false);
  }

  private shift(direction: -1 | 1): void {
    if (direction < 0) this.game.moveLeft();
    else this.game.moveRight();
  }
}
