import { ARR, DAS } from './constants.js';
import { Game } from './game.js';

type Direction = -1 | 1;

/** Anything that can emit keyboard events: the window in the browser, a stub in tests. */
export interface KeyTarget {
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}

/**
 * Translates keyboard events into game actions and implements delayed
 * auto shift (hold left/right to repeat) for horizontal movement.
 */
export class InputController {
  private readonly held = new Map<Direction, boolean>([[-1, false], [1, false]]);
  private active: Direction | 0 = 0;
  private dasTimer = 0;
  private arrTimer = 0;
  private charged = false;

  private readonly onKeyDown = (e: Event) => this.handleKeyDown(e as KeyboardEvent);
  private readonly onKeyUp = (e: Event) => this.handleKeyUp(e as KeyboardEvent);
  private readonly onBlur = () => this.releaseAll();

  constructor(
    private readonly game: Game,
    private readonly target: KeyTarget = window,
  ) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('blur', this.onBlur);
  }

  update(dt: number): void {
    if (this.active === 0) return;

    if (!this.charged) {
      this.dasTimer += dt;
      if (this.dasTimer >= DAS) {
        this.charged = true;
        this.arrTimer = 0;
      }
    }

    if (!this.charged) return;
    this.arrTimer += dt;
    while (this.arrTimer >= ARR) {
      this.arrTimer -= ARR;
      if (!this.game.move(this.active)) {
        this.arrTimer = 0;
        break;
      }
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.repeat) {
      if (HANDLED_KEYS.has(e.code)) e.preventDefault();
      return;
    }

    switch (e.code) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        e.preventDefault();
        const dir: Direction = e.code === 'ArrowLeft' ? -1 : 1;
        this.held.set(dir, true);
        this.start(dir);
        break;
      }
      case 'ArrowDown':
        e.preventDefault();
        this.game.softDropping = true;
        break;
      case 'ArrowUp':
      case 'KeyX':
        e.preventDefault();
        this.game.rotate(1);
        break;
      case 'KeyZ':
      case 'ControlLeft':
        e.preventDefault();
        this.game.rotate(-1);
        break;
      case 'Space':
        e.preventDefault();
        this.game.hardDrop();
        break;
      case 'KeyC':
        e.preventDefault();
        this.game.holdPiece();
        break;
      case 'KeyR':
        if (this.game.state === 'gameover') {
          e.preventDefault();
          this.game.reset();
        }
        break;
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
      const dir: Direction = e.code === 'ArrowLeft' ? -1 : 1;
      this.held.set(dir, false);
      if (this.active === dir) {
        const other = (dir === -1 ? 1 : -1) as Direction;
        if (this.held.get(other)) {
          this.start(other);
        } else {
          this.active = 0;
        }
      }
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      this.game.softDropping = false;
    }
  }

  /** Moves once immediately, then starts the auto shift delay. */
  private start(dir: Direction): void {
    this.active = dir;
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.charged = false;
    this.game.move(dir);
  }

  private releaseAll(): void {
    this.held.set(-1, false);
    this.held.set(1, false);
    this.active = 0;
    this.game.softDropping = false;
  }
}

const HANDLED_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', 'KeyX', 'KeyZ', 'ControlLeft', 'KeyC', 'KeyR',
]);
