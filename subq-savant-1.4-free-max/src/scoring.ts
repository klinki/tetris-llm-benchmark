import type { Piece } from "./piece.js";

export type TSpin = "none" | "mini" | "full";

const MIN_GRAVITY_MS = 16;

export function levelForLines(lines: number): number {
  return 1 + Math.floor(lines / 10);
}

/** Guideline gravity: seconds per row = (0.8 - (level - 1) * 0.007) ^ (level - 1). */
export function gravityIntervalMs(level: number): number {
  const seconds = Math.pow(0.8 - (level - 1) * 0.007, level - 1);
  return Math.max(seconds * 1000, MIN_GRAVITY_MS);
}

/** Soft drop is 20x gravity, matching the Guideline. */
export function softDropIntervalMs(level: number): number {
  return Math.max(gravityIntervalMs(level) / 20, MIN_GRAVITY_MS);
}

const LINE_CLEAR_POINTS = [0, 100, 300, 500, 800] as const;
const TSPIN_POINTS = [400, 800, 1200, 1600] as const;
const TSPIN_MINI_POINTS = [100, 200, 400] as const;

/** Tetrises and T-spin line clears are "difficult" clears for back-to-back bonus. */
export function isDifficultClear(lines: number, tspin: TSpin): boolean {
  return lines === 4 || (tspin !== "none" && lines > 0);
}

/**
 * Guideline scoring for a lock. `backToBack` says whether the previous line
 * clear was difficult, `combo` is the combo count after this clear (-1 = none).
 */
export function lineClearPoints(
  lines: number,
  level: number,
  tspin: TSpin,
  backToBack: boolean,
  combo: number,
): number {
  let base: number;
  if (tspin === "full") base = TSPIN_POINTS[Math.min(lines, 3)];
  else if (tspin === "mini") base = TSPIN_MINI_POINTS[Math.min(lines, 2)];
  else base = LINE_CLEAR_POINTS[Math.min(lines, 4)];

  let points = base * level;
  if (backToBack && isDifficultClear(lines, tspin)) points = Math.floor(points * 1.5);
  if (combo > 0) points += 50 * combo * level;
  return points;
}

/**
 * T-spin detection with the three-corner rule: the last action must have been
 * a rotation and at least three corners around the T's center must be blocked.
 * A T-spin is "full" when both corners in front of the T are blocked, "mini" otherwise.
 */
export function detectTSpin(
  piece: Piece,
  lastActionWasRotation: boolean,
  isBlocked: (x: number, y: number) => boolean,
): TSpin {
  if (piece.type !== "T" || !lastActionWasRotation) return "none";

  const cx = piece.x + 1;
  const cy = piece.y + 1;
  const topLeft = isBlocked(cx - 1, cy - 1);
  const topRight = isBlocked(cx + 1, cy - 1);
  const bottomLeft = isBlocked(cx - 1, cy + 1);
  const bottomRight = isBlocked(cx + 1, cy + 1);
  const blocked = [topLeft, topRight, bottomLeft, bottomRight].filter(Boolean).length;
  if (blocked < 3) return "none";

  const front =
    piece.rotation === 0
      ? [topLeft, topRight]
      : piece.rotation === 1
        ? [topRight, bottomRight]
        : piece.rotation === 2
          ? [bottomLeft, bottomRight]
          : [topLeft, bottomLeft];

  return front.every(Boolean) ? "full" : "mini";
}
