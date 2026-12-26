/** Keyboard mapping and auto-repeat (DAS/ARR) for shifting. */

export const KEYS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'rotateCW',
  KeyX: 'rotateCW',
  KeyZ: 'rotateCCW',
  ControlLeft: 'rotateCCW',
  ArrowDown: 'softDrop',
  Space: 'hardDrop',
  KeyC: 'hold',
  KeyR: 'restart',
} as const;

export type Control = (typeof KEYS)[keyof typeof KEYS];
export type ControlHandler = (control: Control, isDown: boolean) => void;

type Direction = 'left' | 'right';

/** Delayed auto-shift: how long a direction must be held before it repeats. */
const DAS_MS = 170;
/** Auto-repeat rate: time between shifts once auto-shift has started. */
const ARR_MS = 50;

export class Input {
  /** Direction currently being auto-shifted, which is the one pressed most recently. */
  private direction: Direction | null = null;
  private held: Partial<Record<Direction, boolean>> = {};
  private nextRepeat = 0;

  constructor(target: Window, private readonly onControl: ControlHandler) {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.releaseAll);
  }

  /** Fires repeated shifts for the held direction; call once per frame with the frame timestamp. */
  update(now: number): void {
    if (this.direction === null) return;
    while (now >= this.nextRepeat) {
      this.onControl(this.direction, true);
      this.nextRepeat += ARR_MS;
    }
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const control = KEYS[event.code as keyof typeof KEYS];
    if (!control) return;
    event.preventDefault();
    if (event.repeat) return;

    if (control === 'left' || control === 'right') {
      this.held[control] = true;
      this.direction = control;
      this.nextRepeat = event.timeStamp + DAS_MS;
    }
    this.onControl(control, true);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    const control = KEYS[event.code as keyof typeof KEYS];
    if (!control) return;
    event.preventDefault();

    if (control === 'left' || control === 'right') {
      this.held[control] = false;
      if (this.direction === control) this.switchToHeldDirection(event.timeStamp);
    } else {
      this.onControl(control, false);
    }
  };

  private readonly releaseAll = (): void => {
    this.held = {};
    this.direction = null;
    this.onControl('softDrop', false);
  };

  /** When the shifted direction is released, the other direction takes over if it is still held. */
  private switchToHeldDirection(now: number): void {
    const other: Direction | null = this.held.left ? 'left' : this.held.right ? 'right' : null;
    this.direction = other;
    if (other === null) return;
    this.nextRepeat = now + DAS_MS;
    this.onControl(other, true);
  }
}
