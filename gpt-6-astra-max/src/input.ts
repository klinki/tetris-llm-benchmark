import { Game } from "./game.js";

export type Action = "left" | "right" | "cw" | "ccw" | "soft" | "drop" | "hold";
export type Command = "primary" | "pause" | "restart";
const KEYS: Record<string, Action> = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "cw", KeyX: "cw",
  KeyZ: "ccw", ControlLeft: "ccw", ArrowDown: "soft", Space: "drop", KeyC: "hold",
};
const COMMANDS: Record<string, Command> = {
  Enter: "primary", KeyP: "pause", Escape: "pause", KeyR: "restart",
};
export const DAS = 150;
export const ARR = 40;

/** Owns key repeat so movement never depends on the operating system's settings. */
export class Input {
  private pressed = new Map<string, Action>();
  private horizontal: -1 | 0 | 1 = 0;
  private repeatIn = DAS;

  constructor(
    private readonly game: Game,
    private readonly command: (command: Command) => void,
    private readonly blocked: () => boolean,
  ) {
    window.addEventListener("keydown", (event) => {
      if (this.blocked() || event.metaKey || event.altKey || (event.ctrlKey && event.code !== "ControlLeft")) return;
      const target = event.target;
      if (target instanceof HTMLElement && (
        target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
        || (target.closest("button, a") && ["Space", "Enter"].includes(event.code))
      )) return;
      const action = KEYS[event.code];
      const command = COMMANDS[event.code];
      if (!action && !command) return;
      event.preventDefault();
      if (event.repeat) return;
      if (command) this.command(command);
      else if (action) this.press(event.code, action);
    });
    window.addEventListener("keyup", (event) => this.release(event.code));
    window.addEventListener("blur", () => this.loseFocus());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.loseFocus();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => {
      const action = button.dataset.action as Action;
      button.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || this.blocked()) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        this.press(`pointer-${event.pointerId}`, action);
      });
      const release = (event: PointerEvent) => this.release(`pointer-${event.pointerId}`);
      button.addEventListener("pointerup", release);
      button.addEventListener("pointercancel", release);
      button.addEventListener("lostpointercapture", release);
      // Keyboard and assistive-technology activation produce click without pointerdown.
      button.addEventListener("click", (event) => {
        if (event.detail === 0 && !this.blocked()) {
          this.press("accessible-click", action);
          this.release("accessible-click");
        }
      });
    });
  }

  update(milliseconds: number): void {
    if (this.game.status !== "playing" || this.blocked()) {
      this.clear();
      return;
    }
    if (!this.horizontal) return;
    this.repeatIn -= milliseconds;
    while (this.repeatIn <= 0) {
      this.game.move(this.horizontal);
      this.repeatIn += ARR;
    }
  }

  clear(): void {
    this.pressed.clear();
    this.horizontal = 0;
    this.repeatIn = DAS;
    this.game.setSoftDrop(false);
  }

  private press(source: string, action: Action): void {
    if (this.game.status !== "playing" || this.pressed.has(source)) return;
    this.pressed.set(source, action);
    if (action === "left" || action === "right") {
      this.horizontal = action === "left" ? -1 : 1;
      this.repeatIn = DAS;
      this.game.move(this.horizontal);
    } else if (action === "soft") {
      this.game.setSoftDrop(true);
    } else if (action === "cw" || action === "ccw") {
      this.game.rotate(action === "cw" ? 1 : -1);
    } else if (action === "drop") {
      this.game.hardDrop();
    } else if (action === "hold") {
      this.game.hold();
    }
  }

  private release(source: string): void {
    const action = this.pressed.get(source);
    this.pressed.delete(source);
    if (action === "soft") {
      this.game.setSoftDrop([...this.pressed.values()].includes("soft"));
    }
    if (action !== "left" && action !== "right") return;
    const held = [...this.pressed.values()].reverse().find((value) => value === "left" || value === "right");
    const direction = held === "left" ? -1 : held === "right" ? 1 : 0;
    if (direction !== this.horizontal) {
      this.horizontal = direction;
      this.repeatIn = DAS;
      if (direction) this.game.move(direction);
    }
  }

  private loseFocus(): void {
    this.clear();
    this.game.pause();
  }
}
