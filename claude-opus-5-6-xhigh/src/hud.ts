import type { Game, Phase } from "./game.js";
import type { Award } from "./scoreboard.js";

const OVERLAY_TEXT: Record<Phase, readonly [title: string, hint: string]> = {
  playing: ["", ""],
  paused: ["Paused", "Press Esc to resume"],
  gameOver: ["Game Over", "Press R to restart"],
};

/** Updates the text around the matrix: counters, awards and the overlay. */
export class Hud {
  private readonly score = element("score");
  private readonly level = element("level");
  private readonly lines = element("lines");
  private readonly award = element("award");
  private readonly overlay = element("overlay");
  private readonly overlayTitle = element("overlay-title");
  private readonly overlayHint = element("overlay-hint");
  private shownAward: Award | null = null;

  render(game: Game): void {
    const { score, level, lines, lastAward } = game.scoreboard;
    this.score.textContent = score.toLocaleString("en-US");
    this.level.textContent = String(level);
    this.lines.textContent = String(lines);

    const [title, hint] = OVERLAY_TEXT[game.phase];
    this.overlay.hidden = game.phase === "playing";
    this.overlayTitle.textContent = title;
    this.overlayHint.textContent = hint;

    if (lastAward !== this.shownAward) this.showAward(lastAward);
  }

  private showAward(award: Award | null): void {
    this.shownAward = award;
    this.award.replaceChildren();
    if (!award) return;
    // A new element restarts the CSS fade-out animation.
    const message = document.createElement("p");
    message.textContent = [...award.labels, `+${award.points.toLocaleString("en-US")}`].join("\n");
    this.award.append(message);
  }
}

function element(id: string): HTMLElement {
  return document.getElementById(id)!;
}
