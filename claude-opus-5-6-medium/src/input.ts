export type Action =
  | "left"
  | "right"
  | "softDrop"
  | "hardDrop"
  | "rotateCw"
  | "rotateCcw"
  | "hold"
  | "pause"
  | "restart";

type Direction = "left" | "right";

/** Delayed auto shift: how long a direction is held before it repeats. */
const AUTO_SHIFT_DELAY_MS = 167;
const AUTO_SHIFT_INTERVAL_MS = 33;

const KEY_BINDINGS: Readonly<Record<string, Action>> = {
  arrowleft: "left",
  arrowright: "right",
  arrowdown: "softDrop",
  arrowup: "rotateCw",
  x: "rotateCw",
  z: "rotateCcw",
  " ": "hardDrop",
  c: "hold",
  p: "pause",
  escape: "pause",
  r: "restart",
};

function actionFor(event: KeyboardEvent): Action | undefined {
  if (event.code === "ControlLeft") return "rotateCcw";
  return KEY_BINDINGS[event.key.toLowerCase()];
}

/** Translates keyboard events to game actions, including auto shift. */
export class Input {
  softDropping = false;
  /** Held directions; the most recently pressed one is last and wins. */
  private directions: Direction[] = [];
  private shiftTimer = 0;

  constructor(target: Window, private readonly onAction: (action: Action) => void) {
    target.addEventListener("keydown", (event) => this.handleKeyDown(event));
    target.addEventListener("keyup", (event) => this.handleKeyUp(event));
    target.addEventListener("blur", () => this.releaseAll());
  }

  /** Repeats the held direction. */
  update(elapsed: number): void {
    const direction = this.directions.at(-1);
    if (!direction) return;
    this.shiftTimer += elapsed;
    while (this.shiftTimer >= AUTO_SHIFT_DELAY_MS) {
      this.shiftTimer -= AUTO_SHIFT_INTERVAL_MS;
      this.onAction(direction);
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.metaKey || event.altKey) {
      // Browser shortcut. The matching keyup may never arrive, so let go of everything.
      this.releaseAll();
      return;
    }
    const action = actionFor(event);
    if (!action) return;
    event.preventDefault();
    if (event.repeat) return;

    if (action === "softDrop") {
      this.softDropping = true;
      return;
    }
    if (action === "left" || action === "right") {
      this.release(action);
      this.directions.push(action);
    }
    this.onAction(action);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const action = actionFor(event);
    if (action === "softDrop") this.softDropping = false;
    if (action === "left" || action === "right") this.release(action);
  }

  private release(direction: Direction): void {
    this.directions = this.directions.filter((held) => held !== direction);
    this.shiftTimer = 0;
  }

  private releaseAll(): void {
    this.directions = [];
    this.shiftTimer = 0;
    this.softDropping = false;
  }
}
