import { COLS, ROWS, SHAPES, COLORS, PieceType } from './pieces.js';
import { GameState, TetrisGame } from './engine.js';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private nextElements: HTMLElement[] = [];
  private holdElement: HTMLElement;
  private score: HTMLElement;
  private lines: HTMLElement;
  private level: HTMLElement;
  private overlay: HTMLElement;
  private toast: HTMLElement;
  private lastPreview = '';

  constructor(
    private canvas: HTMLCanvasElement,
    nextElements: HTMLElement[],
    holdElement: HTMLElement,
    fields: Record<'score' | 'lines' | 'level', HTMLElement>,
    overlay: HTMLElement,
    toast: HTMLElement,
  ) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is not supported');
    this.ctx = context;
    this.nextElements = nextElements;
    this.holdElement = holdElement;
    this.score = fields.score;
    this.lines = fields.lines;
    this.level = fields.level;
    this.overlay = overlay;
    this.toast = toast;
    this.resize();
  }

  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.game) this.draw(this.game);
  }

  game: TetrisGame | null = null;

  draw(game: TetrisGame): void {
    this.game = game;
    const state = game.snapshot();
    const { width, height } = this.canvas.getBoundingClientRect();
    const cell = width / COLS;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0b0e18';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath(); ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, height); ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * cell); ctx.lineTo(width, y * cell); ctx.stroke();
    }

    const drawBlock = (x: number, y: number, type: PieceType, ghost = false): void => {
      if (y < 0) return;
      const px = x * cell, py = y * cell;
      const inset = Math.max(1, cell * 0.06);
      ctx.save();
      if (ghost) {
        ctx.strokeStyle = COLORS[type];
        ctx.globalAlpha = 0.32;
        ctx.lineWidth = Math.max(1.5, cell * 0.09);
        ctx.strokeRect(px + inset * 2, py + inset * 2, cell - inset * 4, cell - inset * 4);
      } else {
        const gradient = ctx.createLinearGradient(px, py, px, py + cell);
        gradient.addColorStop(0, COLORS[type]);
        gradient.addColorStop(1, shade(COLORS[type], -22));
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(px + inset, py + inset, cell - inset * 2, cell - inset * 2, cell * 0.12);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.28)';
        ctx.fillRect(px + inset * 2, py + inset * 2, cell - inset * 4, Math.max(1, cell * 0.07));
      }
      ctx.restore();
    };

    state.board.forEach((row, y) => row.forEach((value, x) => {
      if (value) drawBlock(x, y, value);
    }));
    if (state.active) {
      const ghost = { ...state.active, y: game.ghostY() };
      for (const { x, y } of cells(ghost.type, ghost.rotation, ghost.x, ghost.y)) drawBlock(x, y, ghost.type, true);
      for (const { x, y } of cells(state.active.type, state.active.rotation, state.active.x, state.active.y)) {
        drawBlock(x, y, state.active.type);
      }
    }

    const previewKey = `${state.next.join('')}|${state.hold}|${state.canHold}`;
    if (previewKey !== this.lastPreview) {
      state.next.forEach((type, i) => drawPreview(this.nextElements[i], type));
      drawPreview(this.holdElement, state.hold, !state.canHold);
      this.lastPreview = previewKey;
    }
    this.score.textContent = state.score.toLocaleString();
    this.lines.textContent = String(state.lines);
    this.level.textContent = String(state.level);

    this.overlay.hidden = state.status === 'playing';
    this.overlay.classList.toggle('gameover', state.status === 'gameover');
    const title = this.overlay.querySelector<HTMLElement>('[data-title]');
    const subtitle = this.overlay.querySelector<HTMLElement>('[data-subtitle]');
    if (title) title.textContent = state.status === 'paused' ? 'Paused' : 'Game Over';
    if (subtitle) subtitle.textContent = state.status === 'paused'
      ? 'Take a breath. Press P or Esc to resume.'
      : `Final score: ${state.score.toLocaleString()} · Press R to play again`;
  }

  showToast(message: string): void {
    this.toast.textContent = message;
    this.toast.classList.remove('show');
    // Restart the CSS entrance animation.
    void this.toast.offsetWidth;
    this.toast.classList.add('show');
  }
}

function cells(type: PieceType, rotation: number, ox: number, oy: number) {
  const matrix = SHAPES[type][rotation]!;
  const result: {x: number; y: number}[] = [];
  matrix.forEach((row, y) => row.forEach((v, x) => { if (v) result.push({ x: ox + x, y: oy + y }); }));
  return result;
}

function drawPreview(element: HTMLElement | undefined, type: PieceType | null, muted = false): void {
  if (!element) return;
  element.replaceChildren();
  element.classList.toggle('muted', muted);
  if (!type) {
    element.setAttribute('aria-label', 'Empty hold slot');
    return;
  }
  const matrix = SHAPES[type][0]!;
  const points = cells(type, 0, 0, 0);
  const minX = Math.min(...points.map(p => p.x));
  const maxX = Math.max(...points.map(p => p.x));
  const minY = Math.min(...points.map(p => p.y));
  const maxY = Math.max(...points.map(p => p.y));
  element.style.setProperty('--preview-cols', String(maxX - minX + 1));
  const grid = document.createElement('div');
  grid.className = 'preview-grid';
  grid.style.gridTemplateColumns = `repeat(${matrix[0]!.length}, 1fr)`;
  grid.setAttribute('aria-label', `${type} piece`);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const block = document.createElement('span');
      if (matrix[y]![x]) {
        block.className = 'preview-block';
        block.style.background = COLORS[type];
      }
      grid.append(block);
    }
  }
  element.append(grid);
}

function shade(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  return `rgb(${clamp((value >> 16) + amount)},${clamp(((value >> 8) & 255) + amount)},${clamp((value & 255) + amount)})`;
}
