import { AutoShift } from "./autoShift.js";
import type { Game } from "./game.js";

type Action =
  | "left"
  | "right"
  | "rotateClockwise"
  | "rotateCounterclockwise"
  | "softDrop"
  | "hardDrop"
  | "hold"
  | "pause"
  | "restart";

/** Physical keys, matched by KeyboardEvent.code. */
const CODE_BINDINGS: Record<string, Action> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "rotateClockwise",
  ArrowDown: "softDrop",
  ControlLeft: "rotateCounterclockwise",
  Space: "hardDrop",
  Escape: "pause",
};

/** Letters, matched by KeyboardEvent.key so they follow the keyboard layout. */
const LETTER_BINDINGS: Record<string, Action> = {
  x: "rotateClockwise",
  z: "rotateCounterclockwise",
  c: "hold",
  r: "restart",
};

/** Translates keyboard events into game actions. */
export class Keyboard {
  private readonly autoShift: AutoShift;

  constructor(private readonly game: Game) {
    this.autoShift = new AutoShift((direction) => game.move(direction));
    window.addEventListener("keydown", (event) => this.onKeyDown(event));
    window.addEventListener("keyup", (event) => this.onKeyUp(event));
    window.addEventListener("blur", () => this.releaseAll());
  }

  /** Repeats the shift while a direction is held. */
  update(elapsedMs: number): void {
    this.autoShift.update(elapsedMs);
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.metaKey) {
      // Leave system shortcuts alone; macOS sends no keyup for keys held with Cmd.
      this.releaseAll();
      return;
    }
    const action = actionFor(event);
    if (!action) return;
    // Keep Ctrl+R working as page reload.
    if (action !== "restart") event.preventDefault();
    if (!event.repeat) this.perform(action);
  }

  private onKeyUp(event: KeyboardEvent): void {
    switch (actionFor(event)) {
      case "left":
        return this.autoShift.release(-1);
      case "right":
        return this.autoShift.release(1);
      case "softDrop":
        this.game.softDropping = false;
    }
  }

  private perform(action: Action): void {
    switch (action) {
      case "left":
        return this.autoShift.press(-1);
      case "right":
        return this.autoShift.press(1);
      case "rotateClockwise":
        return this.game.rotate(1);
      case "rotateCounterclockwise":
        return this.game.rotate(-1);
      case "softDrop":
        this.game.softDropping = true;
        return;
      case "hardDrop":
        return this.game.hardDrop();
      case "hold":
        return this.game.hold();
      case "pause":
        return this.game.togglePause();
      case "restart":
        return this.game.restart();
    }
  }

  private releaseAll(): void {
    this.autoShift.releaseAll();
    this.game.softDropping = false;
  }
}

function actionFor(event: KeyboardEvent): Action | undefined {
  return CODE_BINDINGS[event.code] ?? LETTER_BINDINGS[event.key.toLowerCase()];
}
