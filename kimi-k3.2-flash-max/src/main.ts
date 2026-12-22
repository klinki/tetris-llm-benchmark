import { TetrisGame } from './game.js';
import { KeyboardController, performAction, type GameAction } from './input.js';
import { Renderer } from './renderer.js';

declare global {
  interface Window {
    game: TetrisGame;
    tetris: TetrisGame;
    __tetris: TetrisGame;
    TetrisGame: typeof TetrisGame;
    tetrisApp: {
      game: TetrisGame;
      restart: () => void;
      renderer: Renderer;
      keyboard: KeyboardController;
    };
  }
}

function element<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function init(): void {
  const boardCanvas = element<HTMLCanvasElement>('board');
  if (!boardCanvas) return;

  const holdCanvas = element<HTMLCanvasElement>('hold-canvas');
  const nextCanvas = element<HTMLCanvasElement>('next-canvas');
  const scoreEl = element<HTMLElement>('score');
  const levelEl = element<HTMLElement>('level');
  const linesEl = element<HTMLElement>('lines');
  const bestEl = element<HTMLElement>('best-score');
  const comboEl = element<HTMLElement>('combo');
  const b2bEl = element<HTMLElement>('b2b-indicator');
  const bannerEl = element<HTMLElement>('action-banner');
  const gameOverOverlay = element<HTMLElement>('game-over-overlay');
  const pauseOverlay = element<HTMLElement>('pause-overlay');
  const finalScoreEl = element<HTMLElement>('final-score');
  const finalLinesEl = element<HTMLElement>('final-lines');
  const finalLevelEl = element<HTMLElement>('final-level');
  const announcerEl = element<HTMLElement>('announcer');

  const game = new TetrisGame();
  const renderer = new Renderer(game, boardCanvas, holdCanvas, nextCanvas);
  const keyboard = new KeyboardController(game, window);

  let bestScore = 0;
  try {
    bestScore = Number(localStorage.getItem('tetris-best-score') || '0') || 0;
  } catch {
    bestScore = 0;
  }

  let bannerTimeout: ReturnType<typeof setTimeout> | undefined;
  const showBanner = (text: string): void => {
    if (!bannerEl || !text) return;
    bannerEl.textContent = text;
    bannerEl.classList.add('visible');
    if (bannerTimeout !== undefined) clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => bannerEl.classList.remove('visible'), 1800);
  };

  game.on('lineclear', (detail) => {
    const result = detail as { label?: string };
    if (result?.label) {
      showBanner(result.label);
      if (announcerEl) announcerEl.textContent = result.label;
    }
  });

  game.on('lock', (detail) => {
    const result = detail as { linesCleared?: number; tSpin?: string; label?: string };
    if (result && result.linesCleared === 0 && result.tSpin && result.tSpin !== 'none') {
      showBanner(result.label || (result.tSpin === 'full' ? 'T-SPIN' : 'T-SPIN MINI'));
    }
  });

  game.on('gameover', () => {
    keyboard.releaseAll();
    if (announcerEl) announcerEl.textContent = 'Game Over';
  });

  game.on('restart', () => {
    if (bannerEl) {
      bannerEl.textContent = '';
      bannerEl.classList.remove('visible');
    }
    keyboard.releaseAll();
  });

  const restart = (): void => {
    keyboard.releaseAll();
    game.restart();
  };

  document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.action as GameAction | undefined;
      if (!action) return;
      if (action === 'restart') restart();
      else performAction(game, action);
      button.blur();
    });
  });

  // Clicking the Hold preview is a handy mouse/touch shortcut.
  holdCanvas?.addEventListener('click', () => game.hold());

  // Track board size changes cleanly on window resize (logical coordinates stay 300x600).
  window.addEventListener('resize', () => renderer.render());

  // Expose deterministic handles for debugging and automated tests.
  window.game = game;
  window.tetris = game;
  window.__tetris = game;
  window.TetrisGame = TetrisGame;
  window.tetrisApp = { game, restart, renderer, keyboard };

  let lastScore = -1;
  let lastLevel = -1;
  let lastLines = -1;
  let lastBest = -1;
  let lastCanHold: boolean | null = null;
  let lastComboText = '';
  let lastB2b: boolean | null = null;
  let lastGameOver: boolean | null = null;
  let lastPaused: boolean | null = null;

  const syncHud = (): void => {
    if (game.score > bestScore) {
      bestScore = game.score;
      try {
        localStorage.setItem('tetris-best-score', String(bestScore));
      } catch {
        // Storage may be unavailable in private browsing.
      }
    }

    if (game.score !== lastScore && scoreEl) {
      scoreEl.textContent = String(game.score);
      lastScore = game.score;
    }
    if (game.level !== lastLevel && levelEl) {
      levelEl.textContent = String(game.level);
      lastLevel = game.level;
    }
    if (game.lines !== lastLines && linesEl) {
      linesEl.textContent = String(game.lines);
      lastLines = game.lines;
    }
    if (bestScore !== lastBest && bestEl) {
      bestEl.textContent = String(bestScore);
      lastBest = bestScore;
    }

    const comboText = game.combo > 0 ? `${game.combo + 1}×` : '—';
    if (comboText !== lastComboText && comboEl) {
      comboEl.textContent = comboText;
      lastComboText = comboText;
    }

    if (game.backToBack !== lastB2b && b2bEl) {
      b2bEl.textContent = game.backToBack ? 'Active' : 'Off';
      b2bEl.classList.toggle('active', game.backToBack);
      lastB2b = game.backToBack;
    }

    if (game.canHold !== lastCanHold) {
      document.body.classList.toggle('hold-locked', !game.canHold);
      lastCanHold = game.canHold;
    }

    if (game.gameOver !== lastGameOver) {
      if (gameOverOverlay) gameOverOverlay.hidden = !game.gameOver;
      if (game.gameOver) {
        if (finalScoreEl) finalScoreEl.textContent = String(game.score);
        if (finalLinesEl) finalLinesEl.textContent = String(game.lines);
        if (finalLevelEl) finalLevelEl.textContent = String(game.level);
      }
      lastGameOver = game.gameOver;
    } else if (game.gameOver) {
      if (finalScoreEl) finalScoreEl.textContent = String(game.score);
      if (finalLinesEl) finalLinesEl.textContent = String(game.lines);
      if (finalLevelEl) finalLevelEl.textContent = String(game.level);
    }

    if (game.paused !== lastPaused) {
      if (pauseOverlay) pauseOverlay.hidden = !game.paused;
      lastPaused = game.paused;
    }

    const state = game.gameOver ? 'gameover' : game.paused ? 'paused' : 'playing';
    if (document.body.dataset.gameState !== state) document.body.dataset.gameState = state;
  };

  let lastFrame = performance.now();
  const loop = (now: number): void => {
    const elapsed = Math.min(250, Math.max(0, now - lastFrame));
    lastFrame = now;
    keyboard.update(elapsed);
    game.update(elapsed);
    renderer.render();
    syncHud();
    requestAnimationFrame(loop);
  };

  renderer.render();
  syncHud();
  requestAnimationFrame(loop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
