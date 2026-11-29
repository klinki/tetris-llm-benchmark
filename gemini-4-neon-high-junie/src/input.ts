import type { TetrisGame } from './game.js';

const DAS_MS = 160;
const ARR_MS = 40;

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
]);

export class InputController {
  private readonly game: TetrisGame;
  private leftHeld = false;
  private rightHeld = false;
  private activeDir: -1 | 1 | 0 = 0;
  private dasTimerMs = 0;
  private arrTimerMs = 0;

  constructor(game: TetrisGame) {
    this.game = game;
  }

  attach(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  update(deltaMs: number): void {
    if (this.activeDir === 0 || this.game.gameOver || this.game.paused) {
      return;
    }

    this.dasTimerMs += deltaMs;
    if (this.dasTimerMs < DAS_MS) return;

    this.arrTimerMs += deltaMs;
    while (this.arrTimerMs >= ARR_MS) {
      this.arrTimerMs -= ARR_MS;
      const moved =
        this.activeDir === -1 ? this.game.moveLeft() : this.game.moveRight();
      if (!moved) {
        this.arrTimerMs = 0;
        break;
      }
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const { code } = event;

    if (PREVENT_DEFAULT_CODES.has(code)) {
      event.preventDefault();
    }

    if (event.metaKey || event.altKey) return;

    if (code === 'KeyR' && !event.ctrlKey) {
      if (!event.repeat && this.game.gameOver) {
        this.resetHeldState();
        this.game.reset();
      }
      return;
    }

    if ((code === 'KeyP' || code === 'Escape') && !event.ctrlKey) {
      if (!event.repeat && !this.game.gameOver) {
        this.game.togglePause();
        if (this.game.paused) {
          this.resetHeldState();
        }
      }
      return;
    }

    if (this.game.gameOver || this.game.paused) return;

    if (code === 'ArrowLeft') {
      if (!this.leftHeld) {
        this.leftHeld = true;
        this.startHorizontal(-1);
      }
      return;
    }

    if (code === 'ArrowRight') {
      if (!this.rightHeld) {
        this.rightHeld = true;
        this.startHorizontal(1);
      }
      return;
    }

    if (code === 'ArrowDown') {
      if (!event.repeat) {
        this.game.setSoftDrop(true);
        this.game.softDropStep();
      }
      return;
    }

    if (event.repeat) return;

    if (code === 'ArrowUp' || (code === 'KeyX' && !event.ctrlKey)) {
      this.game.rotateCW();
    } else if (code === 'ControlLeft' || (code === 'KeyZ' && !event.ctrlKey)) {
      this.game.rotateCCW();
    } else if (code === 'Space') {
      this.game.hardDrop();
    } else if (code === 'KeyC' && !event.ctrlKey) {
      this.game.hold();
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    const { code } = event;

    if (code === 'ArrowLeft') {
      this.leftHeld = false;
      if (this.rightHeld) {
        this.startHorizontal(1);
      } else {
        this.stopHorizontal();
      }
    } else if (code === 'ArrowRight') {
      this.rightHeld = false;
      if (this.leftHeld) {
        this.startHorizontal(-1);
      } else {
        this.stopHorizontal();
      }
    } else if (code === 'ArrowDown') {
      this.game.setSoftDrop(false);
    }
  };

  private readonly onBlur = (): void => {
    this.resetHeldState();
  };

  private startHorizontal(dir: -1 | 1): void {
    this.activeDir = dir;
    this.dasTimerMs = 0;
    this.arrTimerMs = 0;
    if (dir === -1) {
      this.game.moveLeft();
    } else {
      this.game.moveRight();
    }
  }

  private stopHorizontal(): void {
    this.activeDir = 0;
    this.dasTimerMs = 0;
    this.arrTimerMs = 0;
  }

  private resetHeldState(): void {
    this.leftHeld = false;
    this.rightHeld = false;
    this.stopHorizontal();
    this.game.setSoftDrop(false);
  }
}
