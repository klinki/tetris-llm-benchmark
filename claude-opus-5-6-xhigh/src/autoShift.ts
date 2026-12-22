/** Guideline timings: hold a direction for DAS, then the piece shifts every ARR. */
export const DELAYED_AUTO_SHIFT_MS = 167;
export const AUTO_REPEAT_RATE_MS = 33;

export type Direction = -1 | 1;

/** Turns held left/right keys into repeated shifts. The most recent key wins. */
export class AutoShift {
  /** Held directions, oldest first. */
  private held: Direction[] = [];
  private timer = 0;

  constructor(private readonly shift: (direction: Direction) => void) {}

  press(direction: Direction): void {
    this.held = [...this.held.filter((other) => other !== direction), direction];
    this.timer = DELAYED_AUTO_SHIFT_MS;
    this.shift(direction);
  }

  release(direction: Direction): void {
    if (this.held.at(-1) === direction) this.timer = DELAYED_AUTO_SHIFT_MS;
    this.held = this.held.filter((other) => other !== direction);
  }

  releaseAll(): void {
    this.held = [];
  }

  update(elapsedMs: number): void {
    const direction = this.held.at(-1);
    if (direction === undefined) return;
    this.timer -= elapsedMs;
    while (this.timer <= 0) {
      this.shift(direction);
      this.timer += AUTO_REPEAT_RATE_MS;
    }
  }
}
