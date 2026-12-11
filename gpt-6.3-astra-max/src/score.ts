export type Spin = 'none' | 'mini' | 'full';

const points = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const perfect = [0, 800, 1200, 1800, 2000];

export function gravityMs(level: number): number {
  const speed = Math.min(level, 15) - 1;
  return 1000 * (0.8 - 0.007 * speed) ** speed;
}

export class Score {
  total = 0;
  lines = 0;
  combo = -1;
  backToBack = false;

  get level() {
    return 1 + Math.floor(this.lines / 10);
  }

  award(rows: number, spin: Spin, empty: boolean, completedSky: boolean) {
    const difficult = rows === 4 || (spin !== 'none' && rows > 0);
    const chained = this.backToBack && difficult;
    let base = points[spin][rows] * (chained ? 1.5 : 1);
    this.combo = rows ? this.combo + 1 : -1;
    if (rows > 0) {
      this.backToBack = difficult;
      base += this.combo * 50;
      if (empty) base += chained && rows === 4 ? 3200 : perfect[rows];
      if (completedSky) base += 1000;
    }
    const earned = base * this.level;
    this.total += earned;
    this.lines += rows;
    return earned;
  }
}
