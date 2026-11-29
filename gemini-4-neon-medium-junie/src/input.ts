import type { TetrisGame } from "./engine.js";

const DAS_MS = 160;
const ARR_MS = 33;

const PREVENT_DEFAULT_CODES = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Space",
]);

export class InputController {
  private readonly game: TetrisGame;
  private moveDir: -1 | 0 | 1 = 0;
  private leftHeld = false;
  private rightHeld = false;
  private downHeld = false;
  private dasTimerMs = 0;
  private arrTimerMs = 0;

  constructor(game: TetrisGame) {
    this.game = game;
  }

  public attach(): () => void {
    const onKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
    const onKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
    const onBlur = () => this.resetHeldKeys();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }

  public isSoftDropping(): boolean {
    return this.downHeld;
  }

  public update(dtMs: number): void {
    if (this.moveDir === 0 || this.game.isGameOver() || this.game.isPaused()) {
      return;
    }

    this.dasTimerMs += dtMs;
    if (this.dasTimerMs < DAS_MS) {
      return;
    }

    this.arrTimerMs += dtMs;
    while (this.arrTimerMs >= ARR_MS) {
      this.arrTimerMs -= ARR_MS;
      if (!this.game.moveHorizontal(this.moveDir)) {
        break;
      }
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (PREVENT_DEFAULT_CODES.has(event.code)) {
      event.preventDefault();
    }

    if (event.repeat) {
      return;
    }

    switch (event.code) {
      case "ArrowLeft":
        this.leftHeld = true;
        this.startHorizontal(-1);
        break;
      case "ArrowRight":
        this.rightHeld = true;
        this.startHorizontal(1);
        break;
      case "ArrowUp":
      case "KeyX":
        this.game.rotate(1);
        break;
      case "KeyZ":
      case "ControlLeft":
        this.game.rotate(-1);
        break;
      case "ArrowDown":
        this.downHeld = true;
        this.game.softDropStep();
        break;
      case "Space":
        this.game.hardDrop();
        break;
      case "KeyC":
        this.game.hold();
        break;
      case "KeyR":
        if (this.game.isGameOver()) {
          this.game.reset();
        }
        break;
      case "KeyP":
      case "Escape":
        this.game.togglePause();
        break;
      default:
        break;
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    switch (event.code) {
      case "ArrowLeft":
        this.leftHeld = false;
        if (this.rightHeld) {
          this.startHorizontal(1);
        } else if (this.moveDir === -1) {
          this.moveDir = 0;
        }
        break;
      case "ArrowRight":
        this.rightHeld = false;
        if (this.leftHeld) {
          this.startHorizontal(-1);
        } else if (this.moveDir === 1) {
          this.moveDir = 0;
        }
        break;
      case "ArrowDown":
        this.downHeld = false;
        break;
      default:
        break;
    }
  }

  private startHorizontal(dir: -1 | 1): void {
    this.moveDir = dir;
    this.dasTimerMs = 0;
    this.arrTimerMs = 0;
    this.game.moveHorizontal(dir);
  }

  private resetHeldKeys(): void {
    this.moveDir = 0;
    this.leftHeld = false;
    this.rightHeld = false;
    this.downHeld = false;
    this.dasTimerMs = 0;
    this.arrTimerMs = 0;
  }
}
