import type { Game } from "./game.js";

type Action =
  | "left"
  | "right"
  | "rotateCW"
  | "rotateCCW"
  | "softDrop"
  | "hardDrop"
  | "hold"
  | "restart"
  | "pause";

/** Physical keys, so the layout works on any keyboard language. */
const KEY_BINDINGS: Readonly<Record<string, Action>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "rotateCW",
  KeyX: "rotateCW",
  KeyZ: "rotateCCW",
  ControlLeft: "rotateCCW",
  ArrowDown: "softDrop",
  Space: "hardDrop",
  KeyC: "hold",
  KeyR: "restart",
  KeyP: "pause",
  Escape: "pause",
};

/** Hold a direction this long before it starts repeating. */
const DAS_MS = 133;

/** Repeat interval once delayed auto shift has started. */
const ARR_MS = 33;

/** Turns key presses into game actions, and repeats side movement while a key is held. */
export class Input {
  /** The direction auto shift is currently repeating, or 0 for none. */
  private direction: -1 | 0 | 1 = 0;
  private leftHeld = false;
  private rightHeld = false;
  private dasTimer = 0;
  private arrTimer = 0;

  constructor(private readonly game: Game) {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.releaseAll);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
  }

  /** Call once per frame: moves the piece sideways while a direction is held. */
  update(elapsedMs: number): void {
    if (this.direction === 0) return;

    const before = this.dasTimer;
    this.dasTimer += elapsedMs;
    if (this.dasTimer < DAS_MS) return;

    // Only the time past the delay feeds the repeat, so the first step is exact.
    this.arrTimer += this.dasTimer - Math.max(before, DAS_MS);
    while (this.arrTimer >= ARR_MS) {
      this.arrTimer -= ARR_MS;
      this.game.move(this.direction);
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.metaKey || event.altKey) return; // leave browser and OS shortcuts alone
    const action = KEY_BINDINGS[event.code];
    if (!action) return;
    if (event.ctrlKey && action === "restart") return; // Ctrl+R still reloads the page
    event.preventDefault();
    if (event.repeat) return; // the key repeat is handled by our own auto shift

    switch (action) {
      case "left":
        this.press(-1);
        break;
      case "right":
        this.press(1);
        break;
      case "rotateCW":
        this.game.rotate(true);
        break;
      case "rotateCCW":
        this.game.rotate(false);
        break;
      case "softDrop":
        this.game.setSoftDrop(true);
        break;
      case "hardDrop":
        this.game.hardDrop();
        break;
      case "hold":
        this.game.hold();
        break;
      case "restart":
        if (this.game.over) this.game.restart();
        break;
      case "pause":
        this.game.togglePause();
        break;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    switch (KEY_BINDINGS[event.code]) {
      case "left":
        this.release(-1);
        break;
      case "right":
        this.release(1);
        break;
      case "softDrop":
        this.game.setSoftDrop(false);
        break;
      default:
        break;
    }
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden && !this.game.paused) this.game.togglePause();
  };

  private readonly releaseAll = (): void => {
    this.leftHeld = false;
    this.rightHeld = false;
    this.direction = 0;
    this.game.setSoftDrop(false);
  };

  /** The newest direction wins and moves at once; holding it then repeats. */
  private press(direction: -1 | 1): void {
    if (direction === -1) this.leftHeld = true;
    else this.rightHeld = true;
    this.direction = direction;
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.game.move(direction);
  }

  /** Falling back to the other key that is still held, if any. */
  private release(direction: -1 | 1): void {
    if (direction === -1) this.leftHeld = false;
    else this.rightHeld = false;
    if (this.direction !== direction) return;

    this.direction = this.leftHeld ? -1 : this.rightHeld ? 1 : 0;
    this.dasTimer = 0;
    this.arrTimer = 0;
  }
}
