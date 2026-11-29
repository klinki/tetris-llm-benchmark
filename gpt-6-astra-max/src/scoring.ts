export type Spin = "none" | "mini" | "full";

export interface ClearInput {
  lines: number;
  spin: Spin;
  level: number;
  combo: number;
  backToBack: boolean;
  perfectClear: boolean;
}

export interface ClearScore {
  points: number;
  combo: number;
  backToBack: boolean;
  backToBackBonus: boolean;
}

/** Scores at the level before this clear. Drop points are awarded separately. */
export function scoreClear(input: ClearInput): ClearScore {
  const { lines, spin, level, perfectClear } = input;
  const difficult = lines > 0 && (lines === 4 || spin !== "none");
  const backToBackBonus = difficult && input.backToBack;
  const table = spin === "full" ? [400, 800, 1200, 1600]
    : spin === "mini" ? [100, 200, 400]
    : [0, 100, 300, 500, 800];
  let points = (table[lines] ?? 0) * level * (backToBackBonus ? 1.5 : 1);
  const combo = lines > 0 ? input.combo + 1 : -1;
  if (combo > 0) points += 50 * combo * level;
  if (perfectClear && lines > 0) {
    points += (lines === 4 && backToBackBonus ? 3200 : [0, 800, 1200, 1800, 2000][lines]!) * level;
  }
  return {
    points,
    combo,
    backToBack: lines > 0 ? difficult : input.backToBack,
    backToBackBonus,
  };
}

/** Guideline marathon gravity, capped at level 15 for endless play. */
export function gravityInterval(level: number): number {
  const speedLevel = Math.max(1, Math.min(15, level));
  return 1000 * (0.8 - (speedLevel - 1) * 0.007) ** (speedLevel - 1);
}
