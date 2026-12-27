import type { Game } from "./game/game.js";

/** Seconds a direction must be held before the piece starts moving on its own. */
const AUTO_REPEAT_DELAY = 0.17;
/** Seconds between moves once auto-repeat has started. */
const AUTO_REPEAT_RATE = 0.05;

type Direction = "left" | "right";

/** Keys the game uses. Their default browser behaviour is suppressed. */
const HANDLED_KEYS: ReadonlySet<string> = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowDown",
  "ArrowUp",
  "Space",
  "KeyX",
  "KeyZ",
  "ControlLeft",
  "KeyC",
  "ShiftLeft",
  "KeyR",
]);

/**
 * Turns keyboard events into game actions.
 *
 *   left / right      move
 *   up / x            rotate clockwise
 *   z / left ctrl     rotate counter-clockwise
 *   down              soft drop while held
 *   space             hard drop
 *   c / shift         hold piece
 *   r                 restart after game over
 */
export class Input {
  /** Directions currently held, the most recently pressed last. */
  private readonly held: Direction[] = [];
  private repeatDelay = 0;
  private repeatTimer = 0;

  constructor(private readonly game: Game) {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.releaseAll);
  }

  /** Advances auto-repeat of the held direction; call once per frame. */
  update(dt: number): void {
    const direction = this.held[this.held.length - 1];
    if (!direction) return;

    this.repeatDelay += dt;
    if (this.repeatDelay < AUTO_REPEAT_DELAY) return;
    this.repeatTimer += dt;
    while (this.repeatTimer >= AUTO_REPEAT_RATE) {
      this.repeatTimer -= AUTO_REPEAT_RATE;
      this.move(direction);
    }
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!HANDLED_KEYS.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;

    const game = this.game;
    switch (event.code) {
      case "ArrowLeft":
        this.press("left");
        break;
      case "ArrowRight":
        this.press("right");
        break;
      case "ArrowDown":
        game.setSoftDropping(true);
        break;
      case "ArrowUp":
      case "KeyX":
        game.rotate(true);
        break;
      case "KeyZ":
      case "ControlLeft":
        game.rotate(false);
        break;
      case "Space":
        game.hardDrop();
        break;
      case "KeyC":
      case "ShiftLeft":
        game.holdPiece();
        break;
      case "KeyR":
        if (game.gameOver) game.reset();
        break;
    }
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    switch (event.code) {
      case "ArrowLeft":
        this.release("left");
        break;
      case "ArrowRight":
        this.release("right");
        break;
      case "ArrowDown":
        this.game.setSoftDropping(false);
        break;
    }
  }

  private releaseAll = (): void => {
    this.held.length = 0;
    this.game.setSoftDropping(false);
  };

  private press(direction: Direction): void {
    const index = this.held.indexOf(direction);
    if (index !== -1) this.held.splice(index, 1);
    this.held.push(direction);
    this.restartRepeat();
    this.move(direction);
  }

  private release(direction: Direction): void {
    const index = this.held.indexOf(direction);
    const wasActive = index === this.held.length - 1;
    if (index !== -1) this.held.splice(index, 1);
    // When the active direction is released, a direction that is still held takes over.
    if (wasActive && this.held.length > 0) {
      this.restartRepeat();
      this.move(this.held[this.held.length - 1]);
    }
  }

  private restartRepeat(): void {
    this.repeatDelay = 0;
    // The first repeated move happens as soon as the delay is over.
    this.repeatTimer = AUTO_REPEAT_RATE;
  }

  private move(direction: Direction): void {
    if (direction === "left") this.game.moveLeft();
    else this.game.moveRight();
  }
}
