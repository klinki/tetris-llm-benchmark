/** Keyboard controls, with our own auto-repeat instead of the OS key repeat. */

import type { Direction, Game } from "./game.js";

/** Delayed auto shift: how long a direction is held before it repeats. */
const DAS = 167;
/** Auto repeat rate: time between repeated moves. */
const ARR = 33;

type Action =
  | "left" | "right" | "softDrop" | "hardDrop"
  | "clockwise" | "counterClockwise" | "hold" | "restart" | "pause";

const BINDINGS: Record<string, Action> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowDown: "softDrop",
  ArrowUp: "clockwise",
  KeyX: "clockwise",
  KeyZ: "counterClockwise",
  ControlLeft: "counterClockwise",
  Space: "hardDrop",
  KeyC: "hold",
  KeyR: "restart",
  KeyP: "pause",
  Escape: "pause",
};

/**
 * Letters follow the printed key (so Z works on QWERTZ too); everything else,
 * including letters on non-Latin layouts, goes by physical position.
 */
function actionFor(event: KeyboardEvent): Action | undefined {
  const code = /^[a-z]$/i.test(event.key) ? `Key${event.key.toUpperCase()}` : event.code;
  return BINDINGS[code];
}

export class Input {
  /** Held movement keys, most recently pressed last. */
  private directions: Direction[] = [];
  private repeatTimer = 0;

  constructor(private readonly game: Game, target: Window) {
    target.addEventListener("keydown", (event) => this.onKeyDown(event));
    target.addEventListener("keyup", (event) => this.onKeyUp(event));
    target.addEventListener("blur", () => this.onBlur());
  }

  update(elapsed: number): void {
    const direction = this.directions.at(-1);
    if (direction === undefined || this.game.phase !== "playing") return;
    this.repeatTimer -= elapsed;
    while (this.repeatTimer <= 0) {
      this.repeatTimer += ARR;
      this.game.move(direction);
    }
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = actionFor(event);
    // Leave browser shortcuts such as Cmd+R alone.
    if (!action || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (event.repeat) return;

    const game = this.game;
    switch (action) {
      case "left": return this.press(-1);
      case "right": return this.press(1);
      case "softDrop": return game.setSoftDrop(true);
      case "hardDrop": return game.hardDrop();
      case "clockwise": game.rotate(1); return;
      case "counterClockwise": game.rotate(-1); return;
      case "hold": return game.hold();
      case "pause": return game.togglePause();
      case "restart":
        if (game.phase === "over") game.restart();
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    const action = actionFor(event);
    if (action === "softDrop") this.game.setSoftDrop(false);
    if (action === "left") this.release(-1);
    if (action === "right") this.release(1);
  }

  private onBlur(): void {
    // Key releases are lost while unfocused.
    this.directions = [];
    this.game.setSoftDrop(false);
    if (this.game.phase === "playing") this.game.togglePause();
  }

  private press(direction: Direction): void {
    this.directions.push(direction);
    this.repeatTimer = DAS;
    this.game.move(direction);
  }

  private release(direction: Direction): void {
    const wasActive = this.directions.at(-1) === direction;
    this.directions = this.directions.filter((held) => held !== direction);
    if (wasActive) this.repeatTimer = DAS;
  }
}
