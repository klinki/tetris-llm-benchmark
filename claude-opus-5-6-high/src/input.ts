import type { RotationDirection } from "./pieces.js";

/** Delay before a held direction starts repeating, and the repeat interval. */
const AUTO_REPEAT_DELAY_MS = 167;
const AUTO_REPEAT_INTERVAL_MS = 33;

export interface Controls {
  move(dx: -1 | 1): void;
  rotate(direction: RotationDirection): void;
  setSoftDrop(enabled: boolean): void;
  hardDrop(): void;
  hold(): void;
  togglePause(): void;
  restart(): void;
}

type Action =
  | "left"
  | "right"
  | "softDrop"
  | "hardDrop"
  | "rotateClockwise"
  | "rotateCounterclockwise"
  | "hold"
  | "pause"
  | "restart";

/** Letters are matched by the character typed, other keys by their physical code. */
const KEY_BINDINGS = new Map<string, Action>([
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
  ["ArrowDown", "softDrop"],
  ["Space", "hardDrop"],
  ["ArrowUp", "rotateClockwise"],
  ["x", "rotateClockwise"],
  ["z", "rotateCounterclockwise"],
  ["ControlLeft", "rotateCounterclockwise"],
  ["c", "hold"],
  ["p", "pause"],
  ["Escape", "pause"],
  ["r", "restart"],
]);

/** Translates keyboard events into game controls, including sideways auto-repeat. */
export class KeyboardInput {
  /** Held directions; the most recently pressed one is last and wins. */
  private directions: (-1 | 1)[] = [];
  private repeatTimer = 0;

  constructor(private readonly controls: Controls) {
    window.addEventListener("keydown", (event) => this.onKeyDown(event));
    window.addEventListener("keyup", (event) => this.onKeyUp(event));
    window.addEventListener("blur", () => this.releaseAll());
  }

  /** Repeats the held direction; call once per frame. */
  update(elapsed: number): void {
    const direction = this.directions.at(-1);
    if (direction === undefined) return;
    this.repeatTimer -= elapsed;
    while (this.repeatTimer <= 0) {
      this.controls.move(direction);
      this.repeatTimer += AUTO_REPEAT_INTERVAL_MS;
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = actionFor(event);
    // Leave Cmd shortcuts and Ctrl+R to the browser. Other Ctrl combinations are
    // played, because left Ctrl itself is a rotation key.
    if (!action || event.metaKey || (event.ctrlKey && action === "restart")) return;
    event.preventDefault();
    if (!event.repeat) this.press(action);
  }

  private onKeyUp(event: KeyboardEvent): void {
    const action = actionFor(event);
    if (action === "left") this.releaseDirection(-1);
    else if (action === "right") this.releaseDirection(1);
    else if (action === "softDrop") this.controls.setSoftDrop(false);
  }

  private press(action: Action): void {
    switch (action) {
      case "left":
        return this.pressDirection(-1);
      case "right":
        return this.pressDirection(1);
      case "softDrop":
        return this.controls.setSoftDrop(true);
      case "hardDrop":
        return this.controls.hardDrop();
      case "rotateClockwise":
        return this.controls.rotate(1);
      case "rotateCounterclockwise":
        return this.controls.rotate(-1);
      case "hold":
        return this.controls.hold();
      case "pause":
        return this.controls.togglePause();
      case "restart":
        return this.controls.restart();
    }
  }

  private pressDirection(direction: -1 | 1): void {
    this.directions = [...this.directions.filter((held) => held !== direction), direction];
    this.repeatTimer = AUTO_REPEAT_DELAY_MS;
    this.controls.move(direction);
  }

  private releaseDirection(direction: -1 | 1): void {
    if (this.directions.at(-1) === direction) this.repeatTimer = AUTO_REPEAT_DELAY_MS;
    this.directions = this.directions.filter((held) => held !== direction);
  }

  private releaseAll(): void {
    this.directions = [];
    this.controls.setSoftDrop(false);
  }
}

function actionFor(event: KeyboardEvent): Action | undefined {
  return KEY_BINDINGS.get(event.code) ?? KEY_BINDINGS.get(event.key.toLowerCase());
}
