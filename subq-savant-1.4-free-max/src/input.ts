export interface InputHandlers {
  moveLeft(): void;
  moveRight(): void;
  rotateCW(): void;
  rotateCCW(): void;
  softDrop(): void;
  hardDrop(): void;
  hold(): void;
  restart(): void;
}

/** Delayed auto shift: wait before repeating a held direction. */
const DAS_MS = 150;
/** Auto repeat rate once DAS has expired. */
const ARR_MS = 40;

const HANDLED_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Space",
  "KeyX",
  "KeyZ",
  "KeyC",
  "KeyR",
  "ControlLeft",
]);

export class Input {
  private left = false;
  private right = false;
  private down = false;
  private direction: -1 | 0 | 1 = 0;
  private dasTimer = 0;
  private arrTimer = 0;
  private dropTimer = 0;

  constructor(
    private readonly handlers: InputHandlers,
    private readonly softDropInterval: () => number,
  ) {}

  attach(target: Window): void {
    target.addEventListener("keydown", this.handleKeyDown);
    target.addEventListener("keyup", this.handleKeyUp);
    target.addEventListener("blur", this.handleBlur);
  }

  /** Advances key repeat timers; call once per frame while the game is running. */
  update(dtMs: number): void {
    if (this.direction !== 0) {
      if (this.dasTimer > 0) {
        this.dasTimer -= dtMs;
        if (this.dasTimer <= 0) {
          this.moveHorizontally();
          this.arrTimer = ARR_MS;
        }
      } else {
        this.arrTimer -= dtMs;
        while (this.arrTimer <= 0) {
          this.moveHorizontally();
          this.arrTimer += ARR_MS;
        }
      }
    }

    if (this.down) {
      this.dropTimer -= dtMs;
      while (this.dropTimer <= 0) {
        this.handlers.softDrop();
        this.dropTimer += this.softDropInterval();
      }
    }
  }

  private moveHorizontally(): void {
    if (this.direction === -1) this.handlers.moveLeft();
    else if (this.direction === 1) this.handlers.moveRight();
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (HANDLED_KEYS.has(event.code)) event.preventDefault();
    if (event.repeat) return;

    switch (event.code) {
      case "ArrowLeft":
        this.left = true;
        this.direction = -1;
        this.dasTimer = DAS_MS;
        this.arrTimer = 0;
        this.handlers.moveLeft();
        break;
      case "ArrowRight":
        this.right = true;
        this.direction = 1;
        this.dasTimer = DAS_MS;
        this.arrTimer = 0;
        this.handlers.moveRight();
        break;
      case "ArrowDown":
        this.down = true;
        this.dropTimer = this.softDropInterval();
        this.handlers.softDrop();
        break;
      case "ArrowUp":
      case "KeyX":
        this.handlers.rotateCW();
        break;
      case "KeyZ":
      case "ControlLeft":
        this.handlers.rotateCCW();
        break;
      case "Space":
        this.handlers.hardDrop();
        break;
      case "KeyC":
        this.handlers.hold();
        break;
      case "KeyR":
        this.handlers.restart();
        break;
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    switch (event.code) {
      case "ArrowLeft":
        this.left = false;
        if (this.direction === -1) {
          this.direction = this.right ? 1 : 0;
          if (this.direction === 1) {
            this.dasTimer = DAS_MS;
            this.arrTimer = 0;
            this.handlers.moveRight();
          }
        }
        break;
      case "ArrowRight":
        this.right = false;
        if (this.direction === 1) {
          this.direction = this.left ? -1 : 0;
          if (this.direction === -1) {
            this.dasTimer = DAS_MS;
            this.arrTimer = 0;
            this.handlers.moveLeft();
          }
        }
        break;
      case "ArrowDown":
        this.down = false;
        break;
    }
  };

  private readonly handleBlur = (): void => {
    this.left = false;
    this.right = false;
    this.down = false;
    this.direction = 0;
  };
}
