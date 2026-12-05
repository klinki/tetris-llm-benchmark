import { ARR_MS, DAS_MS } from './constants.js';
import type { Game } from './game.js';

/** Keyboard bindings, as described in the README. */
const LEFT = ['ArrowLeft'];
const RIGHT = ['ArrowRight'];
const ROTATE_CW = ['ArrowUp', 'KeyX'];
const ROTATE_CCW = ['KeyZ', 'ControlLeft'];
const SOFT_DROP = ['ArrowDown'];
const HARD_DROP = ['Space'];
const HOLD = ['KeyC'];
const RESTART = ['KeyR'];

const HANDLED = [
  ...LEFT,
  ...RIGHT,
  ...ROTATE_CW,
  ...ROTATE_CCW,
  ...SOFT_DROP,
  ...HARD_DROP,
  ...HOLD,
  ...RESTART,
];

/**
 * Translates keyboard state into game actions. Sideways movement uses delayed
 * auto shift (DAS) followed by auto repeat rate (ARR), so a tap moves one cell
 * and a hold glides.
 */
export class Input {
  private direction: -1 | 0 | 1 = 0;
  private dasTimer = 0;
  private arrTimer = 0;

  constructor(
    private readonly game: Game,
    private readonly onRestart: () => void,
  ) {}

  attach(target: Window): void {
    target.addEventListener('keydown', (event) => this.keyDown(event));
    target.addEventListener('keyup', (event) => this.keyUp(event));
    // Release everything if the window loses focus, otherwise keys stay "stuck".
    target.addEventListener('blur', () => this.releaseAll());
  }

  /** Advances held-key auto repeat; call once per frame. */
  update(deltaMs: number): void {
    if (this.direction === 0) return;
    this.dasTimer += deltaMs;
    if (this.dasTimer < DAS_MS) return;
    this.arrTimer += deltaMs;
    while (this.arrTimer >= ARR_MS) {
      this.arrTimer -= ARR_MS;
      this.game.move(this.direction);
    }
  }

  private keyDown(event: KeyboardEvent): void {
    const code = event.code;
    if (!HANDLED.includes(code)) return;
    event.preventDefault();
    if (event.repeat) return;

    if (LEFT.includes(code)) this.pressDirection(-1);
    else if (RIGHT.includes(code)) this.pressDirection(1);
    else if (ROTATE_CW.includes(code)) this.game.rotate(1);
    else if (ROTATE_CCW.includes(code)) this.game.rotate(-1);
    else if (SOFT_DROP.includes(code)) this.game.softDropping = true;
    else if (HARD_DROP.includes(code)) this.game.hardDrop();
    else if (HOLD.includes(code)) this.game.holdPiece();
    else if (RESTART.includes(code) && this.game.over) this.onRestart();
  }

  private keyUp(event: KeyboardEvent): void {
    if (SOFT_DROP.includes(event.code)) this.game.softDropping = false;
    else if (LEFT.includes(event.code) && this.direction === -1) this.direction = 0;
    else if (RIGHT.includes(event.code) && this.direction === 1) this.direction = 0;
  }

  private pressDirection(direction: -1 | 1): void {
    if (this.direction === direction) return;
    this.direction = direction;
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.game.move(direction);
  }

  private releaseAll(): void {
    this.direction = 0;
    this.game.softDropping = false;
  }
}
