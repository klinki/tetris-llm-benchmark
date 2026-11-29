import type { TetrisGame } from './game.js';

const DAS_MS = 167;
const ARR_MS = 33;

export class InputController {
  private readonly game: TetrisGame;
  private readonly onRestart: () => void;

  private leftHeld = false;
  private rightHeld = false;
  private activeDir: -1 | 0 | 1 = 0;
  private dasTimerMs = 0;
  private arrTimerMs = 0;

  private readonly boundKeyDown: (e: KeyboardEvent) => void;
  private readonly boundKeyUp: (e: KeyboardEvent) => void;
  private readonly boundBlur: () => void;

  constructor(game: TetrisGame, onRestart: () => void) {
    this.game = game;
    this.onRestart = onRestart;

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.reset.bind(this);
  }

  public attach(): void {
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    this.reset();
  }

  public reset(): void {
    this.leftHeld = false;
    this.rightHeld = false;
    this.activeDir = 0;
    this.dasTimerMs = 0;
    this.arrTimerMs = 0;
    this.game.setSoftDrop(false);
  }

  public update(dtMs: number): void {
    if (this.activeDir === 0 || this.game.gameOver || this.game.paused) {
      return;
    }

    if (this.dasTimerMs < DAS_MS) {
      this.dasTimerMs += dtMs;
      if (this.dasTimerMs < DAS_MS) {
        return;
      }
      this.arrTimerMs = this.dasTimerMs - DAS_MS;
      this.stepDirection();
    } else {
      this.arrTimerMs += dtMs;
    }

    while (this.arrTimerMs >= ARR_MS) {
      this.arrTimerMs -= ARR_MS;
      this.stepDirection();
    }
  }

  private stepDirection(): void {
    if (this.activeDir === -1) {
      this.game.moveLeft();
    } else if (this.activeDir === 1) {
      this.game.moveRight();
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.metaKey || e.altKey) {
      return;
    }

    const code = e.code;
    const key = e.key.toLowerCase();

    const isLeft = code === 'ArrowLeft' || e.key === 'ArrowLeft';
    const isRight = code === 'ArrowRight' || e.key === 'ArrowRight';
    const isUp = code === 'ArrowUp' || e.key === 'ArrowUp';
    const isDown = code === 'ArrowDown' || e.key === 'ArrowDown';
    const isSpace = code === 'Space' || e.key === ' ';
    const isEscape = code === 'Escape' || e.key === 'Escape';
    const isLeftCtrl =
      code === 'ControlLeft' || (e.key === 'Control' && e.location === 1);

    if (isLeft || isRight || isUp || isDown || isSpace) {
      e.preventDefault();
    }

    if (key === 'r' && !e.ctrlKey) {
      if (!e.repeat && this.game.gameOver) {
        e.preventDefault();
        this.reset();
        this.onRestart();
      }
      return;
    }

    if (isEscape || (key === 'p' && !e.ctrlKey)) {
      if (!e.repeat && !this.game.gameOver) {
        e.preventDefault();
        this.game.togglePause();
        if (this.game.paused) {
          this.reset();
        }
      }
      return;
    }

    if (this.game.gameOver || this.game.paused) {
      return;
    }

    if (isLeft) {
      if (!e.repeat) {
        this.leftHeld = true;
        this.activeDir = -1;
        this.dasTimerMs = 0;
        this.arrTimerMs = 0;
        this.game.moveLeft();
      }
      return;
    }

    if (isRight) {
      if (!e.repeat) {
        this.rightHeld = true;
        this.activeDir = 1;
        this.dasTimerMs = 0;
        this.arrTimerMs = 0;
        this.game.moveRight();
      }
      return;
    }

    if (isDown) {
      if (!e.repeat) {
        this.game.setSoftDrop(true);
      }
      return;
    }

    if (isSpace) {
      if (!e.repeat) {
        this.game.hardDrop();
      }
      return;
    }

    if (isUp || (key === 'x' && !e.ctrlKey)) {
      if (!e.repeat) {
        e.preventDefault();
        this.game.rotateCW();
      }
      return;
    }

    if (isLeftCtrl || key === 'z') {
      if (!e.repeat) {
        e.preventDefault();
        this.game.rotateCCW();
      }
      return;
    }

    if (key === 'c' && !e.ctrlKey) {
      if (!e.repeat) {
        e.preventDefault();
        this.game.hold();
      }
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const isLeft = e.code === 'ArrowLeft' || e.key === 'ArrowLeft';
    const isRight = e.code === 'ArrowRight' || e.key === 'ArrowRight';
    const isDown = e.code === 'ArrowDown' || e.key === 'ArrowDown';

    if (isLeft) {
      this.leftHeld = false;
      if (this.rightHeld) {
        this.activeDir = 1;
        this.dasTimerMs = 0;
        this.arrTimerMs = 0;
      } else {
        this.activeDir = 0;
      }
    } else if (isRight) {
      this.rightHeld = false;
      if (this.leftHeld) {
        this.activeDir = -1;
        this.dasTimerMs = 0;
        this.arrTimerMs = 0;
      } else {
        this.activeDir = 0;
      }
    } else if (isDown) {
      this.game.setSoftDrop(false);
    }
  }
}
