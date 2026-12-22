import {
  COLS,
  ROWS,
  COLORS,
  NEXT_COUNT,
  type PieceType,
} from './constants.js';
import { SHAPES, getCells } from './tetromino.js';
import { TetrisGame, type LockResult } from './engine.js';

const CELL = 30;
const BOARD_WIDTH = COLS * CELL;
const BOARD_HEIGHT = ROWS * CELL;
const DAS_MS = 150;
const ARR_MS = 35;
const BEST_KEY = 'tetrisjs-best-score';

function getCanvas(id: string): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.getElementById(id) as HTMLCanvasElement | null;
  if (!canvas) throw new Error(`Missing canvas #${id}`);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(`Canvas #${id} has no 2D context`);
  const dpr = window.devicePixelRatio || 1;
  const logicalW = Number(canvas.getAttribute('width'));
  const logicalH = Number(canvas.getAttribute('height'));
  canvas.width = logicalW * dpr;
  canvas.height = logicalH * dpr;
  ctx.scale(dpr, dpr);
  return { canvas, ctx };
}

function drawBlock(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  color: string,
  ghost = false,
): void {
  if (ghost) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = color;
    ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, size - 4, size - 4);
    ctx.restore();
    return;
  }

  ctx.fillStyle = color;
  ctx.fillRect(px, py, size, size);
  // Simple bevel: lighter top/left, darker bottom/right.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(px, py, size, 3);
  ctx.fillRect(px, py, 3, size);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(px, py + size - 3, size, 3);
  ctx.fillRect(px + size - 3, py, 3, size);
}

function drawMiniPiece(
  ctx: CanvasRenderingContext2D,
  type: PieceType | null,
  centerX: number,
  centerY: number,
  boxSize: number,
): void {
  if (!type) return;
  const matrix = SHAPES[type][0];
  const filled: Array<[number, number]> = [];
  matrix.forEach((row, r) => {
    row.forEach((val, c) => {
      if (val) filled.push([c, r]);
    });
  });
  const minX = Math.min(...filled.map(([c]) => c));
  const maxX = Math.max(...filled.map(([c]) => c));
  const minY = Math.min(...filled.map(([, r]) => r));
  const maxY = Math.max(...filled.map(([, r]) => r));
  const cell = boxSize / 5;
  const w = (maxX - minX + 1) * cell;
  const h = (maxY - minY + 1) * cell;
  const startX = centerX - w / 2;
  const startY = centerY - h / 2;
  for (const [c, r] of filled) {
    drawBlock(
      ctx,
      startX + (c - minX) * cell,
      startY + (r - minY) * cell,
      cell,
      COLORS[type],
    );
  }
}

function formatLabel(lock: LockResult): string {
  const parts: string[] = [];
  const lineNames = ['', 'Single', 'Double', 'Triple', 'Tetris'];
  if (lock.tspin === 'full') {
    parts.push(`T-Spin ${lineNames[lock.lines] || ''}`.trim());
  } else if (lock.tspin === 'mini') {
    parts.push(`T-Spin Mini ${lineNames[lock.lines] || ''}`.trim());
  } else if (lock.lines > 0) {
    parts.push(lineNames[lock.lines] || '');
  }
  if (lock.backToBack) parts.unshift('B2B');
  if (lock.perfectClear) parts.push('Perfect Clear!');
  let text = parts.join(' · ');
  if (lock.combo > 0) text += `${text ? ' · ' : ''}Combo ×${lock.combo}`;
  return text;
}

class TetrisApp {
  private game = new TetrisGame();
  private boardView = getCanvas('board');
  private holdView = getCanvas('hold');
  private nextView = getCanvas('next');

  private scoreEl = document.getElementById('score')!;
  private bestEl = document.getElementById('best')!;
  private levelEl = document.getElementById('level')!;
  private linesEl = document.getElementById('lines')!;
  private bannerEl = document.getElementById('banner')!;
  private overlayEl = document.getElementById('overlay')!;
  private overlayTitleEl = document.getElementById('overlay-title')!;
  private overlayTextEl = document.getElementById('overlay-text')!;

  private bestScore = 0;
  private bannerUntil = 0;
  private shownLock: LockResult | null = null;
  private lastTime = 0;

  // Horizontal auto-shift (DAS / ARR)
  private heldKeys: string[] = [];
  private dasTimer = 0;
  private arrTimer = 0;

  constructor() {
    try {
      this.bestScore = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      this.bestScore = 0;
    }

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('blur', () => this.releaseKeys());

    const restartBtn = document.getElementById('restart-btn');
    restartBtn?.addEventListener('click', () => this.restart());

    requestAnimationFrame((t) => this.loop(t));
  }

  private releaseKeys(): void {
    this.heldKeys = [];
    this.game.setSoftDrop(false);
    this.dasTimer = 0;
    this.arrTimer = 0;
  }

  private restart(): void {
    this.game.reset();
    this.releaseKeys();
    this.shownLock = null;
    this.bannerEl.textContent = '';
    this.overlayEl.classList.add('hidden');
    this.updateStats();
  }

  private onKeyDown(e: KeyboardEvent): void {
    const controlled = [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Space',
    ];
    if (controlled.includes(e.code)) e.preventDefault();

    if (e.code === 'KeyR') {
      if (!e.repeat) this.restart();
      return;
    }

    if (this.game.gameOver) return;

    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (!e.repeat) this.game.togglePause();
      return;
    }

    if (e.repeat) return;

    switch (e.code) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        const code = e.code;
        if (!this.heldKeys.includes(code)) this.heldKeys.push(code);
        this.horizontalKeyDown(code === 'ArrowLeft' ? -1 : 1);
        break;
      }
      case 'ArrowUp':
      case 'KeyX':
        this.game.rotate(1);
        break;
      case 'KeyZ':
      case 'ControlLeft':
        this.game.rotate(-1);
        break;
      case 'ArrowDown':
        this.game.setSoftDrop(true);
        break;
      case 'Space':
        this.game.hardDrop();
        break;
      case 'KeyC':
        this.game.hold();
        break;
    }
  }

  private horizontalKeyDown(dir: -1 | 1): void {
    this.game.move(dir);
    this.dasTimer = DAS_MS;
    this.arrTimer = 0;
  }

  private onKeyUp(e: KeyboardEvent): void {
    if (e.code === 'ArrowDown') {
      this.game.setSoftDrop(false);
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      this.heldKeys = this.heldKeys.filter((k) => k !== e.code);
      const nextDir = this.currentHorizontalDir();
      if (nextDir !== 0) this.horizontalKeyDown(nextDir);
    }
  }

  private currentHorizontalDir(): -1 | 0 | 1 {
    const last = this.heldKeys[this.heldKeys.length - 1];
    if (last === 'ArrowLeft') return -1;
    if (last === 'ArrowRight') return 1;
    return 0;
  }

  private loop(time: number): void {
    const dt = this.lastTime === 0 ? 0 : Math.min(time - this.lastTime, 100);
    this.lastTime = time;

    if (!this.game.gameOver && !this.game.paused) {
      const dir = this.currentHorizontalDir();
      if (dir !== 0) {
        if (this.dasTimer > 0) {
          this.dasTimer -= dt;
          if (this.dasTimer <= 0) {
            this.arrTimer = 0;
          }
        } else {
          this.arrTimer += dt;
          while (this.arrTimer >= ARR_MS) {
            this.arrTimer -= ARR_MS;
            this.game.move(dir);
          }
        }
      }
      this.game.update(dt);
    }

    if (this.game.score > this.bestScore) {
      this.bestScore = this.game.score;
      try {
        localStorage.setItem(BEST_KEY, String(this.bestScore));
      } catch {
        // Ignore storage failures (e.g. private mode).
      }
    }

    this.updateStats();
    this.updateBanner(time);
    this.updateOverlay();
    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }

  private updateStats(): void {
    this.scoreEl.textContent = this.game.score.toLocaleString();
    this.bestEl.textContent = this.bestScore.toLocaleString();
    this.levelEl.textContent = String(this.game.level);
    this.linesEl.textContent = String(this.game.lines);
  }

  private updateBanner(time: number): void {
    if (this.game.lastLock !== this.shownLock) {
      this.shownLock = this.game.lastLock;
      if (this.shownLock) {
        const label = formatLabel(this.shownLock);
        if (label) {
          this.bannerEl.textContent = label;
          this.bannerUntil = time + 1800;
        }
      }
    }
    if (this.bannerUntil > 0 && time > this.bannerUntil) {
      this.bannerEl.textContent = '';
      this.bannerUntil = 0;
    }
  }

  private updateOverlay(): void {
    if (this.game.gameOver) {
      this.overlayTitleEl.textContent = 'Game Over';
      this.overlayTextEl.textContent = 'Press R to play again';
      this.overlayEl.classList.remove('hidden');
    } else if (this.game.paused) {
      this.overlayTitleEl.textContent = 'Paused';
      this.overlayTextEl.textContent = 'Press P or Esc to resume';
      this.overlayEl.classList.remove('hidden');
    } else {
      this.overlayEl.classList.add('hidden');
    }
  }

  private render(): void {
    const ctx = this.boardView.ctx;
    ctx.fillStyle = '#10131c';
    ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

    // Grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL + 0.5, 0);
      ctx.lineTo(x * CELL + 0.5, BOARD_HEIGHT);
      ctx.stroke();
    }
    for (let y = 1; y < ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL + 0.5);
      ctx.lineTo(BOARD_WIDTH, y * CELL + 0.5);
      ctx.stroke();
    }

    // Locked cells
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.game.board[r][c];
        if (cell) drawBlock(ctx, c * CELL, r * CELL, CELL, COLORS[cell]);
      }
    }

    // Ghost + active piece
    const active = this.game.active;
    const ghostY = this.game.getGhostY();
    if (ghostY !== active.y) {
      for (const cell of getCells(active.type, active.rotation, active.x, ghostY)) {
        if (cell.y >= 0) {
          drawBlock(ctx, cell.x * CELL, cell.y * CELL, CELL, COLORS[active.type], true);
        }
      }
    }
    for (const cell of getCells(active.type, active.rotation, active.x, active.y)) {
      if (cell.y >= 0) {
        drawBlock(ctx, cell.x * CELL, cell.y * CELL, CELL, COLORS[active.type]);
      }
    }

    // Hold box
    const hctx = this.holdView.ctx;
    hctx.clearRect(0, 0, 120, 100);
    drawMiniPiece(hctx, this.game.holdPiece, 60, 50, 100);
    this.holdView.canvas.classList.toggle('dimmed', !this.game.canHold);

    // Next queue
    const nctx = this.nextView.ctx;
    nctx.clearRect(0, 0, 120, 320);
    const upcoming = this.game.nextQueue.slice(0, NEXT_COUNT);
    upcoming.forEach((type, i) => {
      drawMiniPiece(nctx, type, 60, 32 + i * 62, i === 0 ? 108 : 88);
    });
  }
}

new TetrisApp();
