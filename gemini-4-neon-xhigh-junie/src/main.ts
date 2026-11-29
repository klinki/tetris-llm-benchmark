import { TetrisGame } from './game.js';
import { InputController } from './input.js';
import { GameRenderer } from './renderer.js';

const HIGH_SCORE_KEY = 'tetrisjs_high_score';
const MAX_FRAME_DT_MS = 100;
const CALLOUT_DURATION_MS = 1800;

function loadHighScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number): void {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function requireElement<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required element #${id}`);
  }
  return el as T;
}

function bootstrap(): void {
  const boardCanvas = requireElement<HTMLCanvasElement>('board-canvas');
  const holdCanvas = requireElement<HTMLCanvasElement>('hold-canvas');
  const nextCanvas = requireElement<HTMLCanvasElement>('next-canvas');

  const scoreEl = requireElement<HTMLElement>('stat-score');
  const highScoreEl = requireElement<HTMLElement>('stat-high-score');
  const levelEl = requireElement<HTMLElement>('stat-level');
  const linesEl = requireElement<HTMLElement>('stat-lines');

  const calloutEl = requireElement<HTMLElement>('callout');
  const calloutTitleEl = requireElement<HTMLElement>('callout-title');
  const calloutSubEl = requireElement<HTMLElement>('callout-sub');

  const overlayEl = requireElement<HTMLElement>('board-overlay');
  const overlayTitleEl = requireElement<HTMLElement>('overlay-title');
  const overlayDetailEl = requireElement<HTMLElement>('overlay-detail');
  const overlayHintEl = requireElement<HTMLElement>('overlay-hint');

  const pauseBtn = requireElement<HTMLButtonElement>('btn-pause');
  const restartBtn = requireElement<HTMLButtonElement>('btn-restart');

  const game = new TetrisGame();
  const renderer = new GameRenderer({ boardCanvas, holdCanvas, nextCanvas });

  let highScore = loadHighScore();
  let lastSeenEventId = 0;
  let calloutRemainingMs = 0;

  const handleRestart = (): void => {
    game.restart();
    lastSeenEventId = 0;
    calloutRemainingMs = 0;
    calloutEl.classList.remove('visible');
    restartBtn.blur();
  };

  const input = new InputController(game, handleRestart);
  input.attach();

  pauseBtn.addEventListener('click', () => {
    game.togglePause();
    if (game.paused) {
      input.reset();
    }
    pauseBtn.blur();
  });

  restartBtn.addEventListener('click', () => {
    input.reset();
    handleRestart();
  });

  let lastTimestamp = performance.now();

  const updateHud = (dtMs: number): void => {
    if (game.score > highScore) {
      highScore = game.score;
      saveHighScore(highScore);
    }

    scoreEl.textContent = game.score.toLocaleString();
    highScoreEl.textContent = highScore.toLocaleString();
    levelEl.textContent = String(game.level);
    linesEl.textContent = String(game.lines);

    if (game.eventId !== lastSeenEventId && game.lastClearEvent) {
      lastSeenEventId = game.eventId;
      const ev = game.lastClearEvent;
      calloutTitleEl.textContent = ev.label;

      const tags: string[] = [];
      if (ev.backToBack) tags.push('BACK-TO-BACK');
      if (ev.combo > 0) tags.push(`COMBO x${ev.combo}`);
      tags.push(`+${ev.points}`);
      calloutSubEl.textContent = tags.join(' · ');

      calloutRemainingMs = CALLOUT_DURATION_MS;
      calloutEl.classList.add('visible');
    } else if (calloutRemainingMs > 0) {
      calloutRemainingMs -= dtMs;
      if (calloutRemainingMs <= 0) {
        calloutEl.classList.remove('visible');
      }
    }

    if (game.gameOver) {
      overlayEl.classList.add('visible');
      overlayTitleEl.textContent = 'GAME OVER';
      overlayDetailEl.textContent = `Score ${game.score.toLocaleString()} · Level ${game.level} · ${game.lines} Lines`;
      overlayHintEl.textContent = 'Press R to Restart';
      pauseBtn.textContent = 'Pause';
      pauseBtn.disabled = true;
    } else if (game.paused) {
      overlayEl.classList.add('visible');
      overlayTitleEl.textContent = 'PAUSED';
      overlayDetailEl.textContent = `Level ${game.level} · ${game.lines} Lines`;
      overlayHintEl.textContent = 'Press P or Esc to Resume';
      pauseBtn.textContent = 'Resume';
      pauseBtn.disabled = false;
    } else {
      overlayEl.classList.remove('visible');
      pauseBtn.textContent = 'Pause';
      pauseBtn.disabled = false;
    }
  };

  const frame = (now: number): void => {
    const dtMs = Math.min(Math.max(0, now - lastTimestamp), MAX_FRAME_DT_MS);
    lastTimestamp = now;

    input.update(dtMs);
    game.tick(dtMs);
    renderer.render(game);
    updateHud(dtMs);

    window.requestAnimationFrame(frame);
  };

  renderer.render(game);
  updateHud(0);
  window.requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
