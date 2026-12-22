import { ARR_MS, DAS_MS } from './constants.js';
import type { TetrisGame } from './game.js';

export type GameAction =
  | 'left'
  | 'right'
  | 'rotate-cw'
  | 'rotate-ccw'
  | 'soft-drop'
  | 'hard-drop'
  | 'hold'
  | 'restart'
  | 'pause';

const KEY_MAP: Record<string, GameAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'rotate-cw',
  KeyX: 'rotate-cw',
  x: 'rotate-cw',
  X: 'rotate-cw',
  KeyZ: 'rotate-ccw',
  z: 'rotate-ccw',
  Z: 'rotate-ccw',
  Control: 'rotate-ccw',
  ControlLeft: 'rotate-ccw',
  ControlRight: 'rotate-ccw',
  ArrowDown: 'soft-drop',
  Space: 'hard-drop',
  ' ': 'hard-drop',
  KeyC: 'hold',
  c: 'hold',
  C: 'hold',
  KeyR: 'restart',
  r: 'restart',
  R: 'restart',
  KeyP: 'pause',
  p: 'pause',
  P: 'pause',
};

export function mapKeyToAction(key: string, code?: string): GameAction | null {
  if (code && KEY_MAP[code]) return KEY_MAP[code];
  if (key && KEY_MAP[key]) return KEY_MAP[key];
  return null;
}

/** Execute a single discrete action on the game. */
export function performAction(game: TetrisGame, action: GameAction): void {
  switch (action) {
    case 'left':
      game.moveLeft();
      break;
    case 'right':
      game.moveRight();
      break;
    case 'rotate-cw':
      game.rotateClockwise();
      break;
    case 'rotate-ccw':
      game.rotateCounterClockwise();
      break;
    case 'soft-drop':
      game.moveDown();
      break;
    case 'hard-drop':
      game.hardDrop();
      break;
    case 'hold':
      game.hold();
      break;
    case 'restart':
      game.restart();
      break;
    case 'pause':
      game.togglePause();
      break;
  }
}

/** Keyboard handler with DAS/ARR auto-repeat, independent of OS key-repeat settings. */
export class KeyboardController {
  private leftHeld = false;
  private rightHeld = false;
  private downHeld = false;
  private direction: -1 | 0 | 1 = 0;
  private heldTime = 0;
  private repeatTime = 0;

  constructor(
    private readonly game: TetrisGame,
    private readonly target: Window | HTMLElement = window,
  ) {
    this.target.addEventListener('keydown', this.onKeyDown as EventListener);
    this.target.addEventListener('keyup', this.onKeyUp as EventListener);
    window.addEventListener('blur', this.releaseAll);
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.onKeyDown as EventListener);
    this.target.removeEventListener('keyup', this.onKeyUp as EventListener);
    window.removeEventListener('blur', this.releaseAll);
  }

  releaseAll = (): void => {
    this.leftHeld = false;
    this.rightHeld = false;
    this.downHeld = false;
    this.direction = 0;
    this.heldTime = 0;
    this.repeatTime = 0;
    this.game.setSoftDrop(false);
  };

  /** Called each animation frame for horizontal auto-repeat and held soft drop. */
  update(deltaMs: number): void {
    if (this.game.gameOver || this.game.paused) {
      this.game.setSoftDrop(false);
      return;
    }

    // Keep soft drop active across piece locks while ArrowDown remains held.
    if (this.downHeld && !this.game.softDropActive) this.game.setSoftDrop(true);

    if (this.direction === 0) return;
    this.heldTime += deltaMs;
    if (this.heldTime < DAS_MS) return;

    this.repeatTime += deltaMs;
    const moves = Math.min(BOARD_STEP_CAP, Math.floor(this.repeatTime / ARR_MS));
    if (moves <= 0) return;
    this.repeatTime -= moves * ARR_MS;

    for (let i = 0; i < moves; i += 1) {
      const moved = this.direction < 0 ? this.game.moveLeft() : this.game.moveRight();
      if (!moved) break;
    }
  }

  private setDirection(direction: -1 | 0 | 1, moveImmediately: boolean): void {
    this.direction = direction;
    this.heldTime = 0;
    this.repeatTime = 0;
    if (direction !== 0 && moveImmediately) {
      if (direction < 0) this.game.moveLeft();
      else this.game.moveRight();
    }
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.metaKey || event.altKey) return;
    const action = mapKeyToAction(event.key, event.code);
    if (!action) return;
    event.preventDefault();

    if (event.repeat) return;

    switch (action) {
      case 'left':
        this.leftHeld = true;
        this.setDirection(-1, true);
        break;
      case 'right':
        this.rightHeld = true;
        this.setDirection(1, true);
        break;
      case 'soft-drop':
        this.downHeld = true;
        this.game.setSoftDrop(true);
        this.game.moveDown();
        break;
      default:
        performAction(this.game, action);
        break;
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    const action = mapKeyToAction(event.key, event.code);
    if (!action) return;
    if (
      action === 'left' ||
      action === 'right' ||
      action === 'soft-drop' ||
      action === 'rotate-ccw'
    ) {
      event.preventDefault();
    }

    if (action === 'left') {
      this.leftHeld = false;
      if (this.rightHeld) this.setDirection(1, false);
      else if (this.direction === -1) this.setDirection(0, false);
    } else if (action === 'right') {
      this.rightHeld = false;
      if (this.leftHeld) this.setDirection(-1, false);
      else if (this.direction === 1) this.setDirection(0, false);
    } else if (action === 'soft-drop') {
      this.downHeld = false;
      this.game.setSoftDrop(false);
    }
  };
}

const BOARD_STEP_CAP = 10;
