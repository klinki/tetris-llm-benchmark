import { COLS, ROWS, SKYLINE, VISIBLE_ROWS } from './board.js';
import type { Game } from './game.js';
import { PIECE_TYPES, SHAPES, type PieceType } from './pieces.js';
import { PREVIEW_COUNT, type Award } from './rules.js';

/** Size of a board cell in CSS pixels, before the layout scales the canvas. */
const CELL = 32;
/** How much of the first hidden row shows, so that new pieces can be seen. */
const PEEK = 0.5;
const PREVIEW_CELL = 22;
const PREVIEW_COLS = 5;
const PREVIEW_SLOT_ROWS = 3;

/** One mineral colour per shape. */
const COLORS: Record<PieceType, string> = {
  I: '#d0692f', // copper
  O: '#4570cf', // lapis
  T: '#6f9d45', // moss
  S: '#9560c2', // amethyst
  Z: '#d9b22f', // ochre
  J: '#bd3f62', // garnet
  L: '#2d9f92', // jade
};

const CLEAR_NAMES = ['', 'Single', 'Double', 'Triple', 'Quad'];
const TSPIN_NAMES = { none: '', mini: 'Mini T-spin', full: 'T-spin' };

// Stone artwork, drawn on a 32 x 32 grid.
const OUTLINE = [5, 1, 27, 2, 31, 7, 30, 27, 25, 31, 6, 30, 1, 25, 2, 6];
const LIT_EDGE = [5, 1, 27, 2, 23, 7, 9, 8, 7, 23, 1, 25, 2, 6];
const SHADED_EDGE = [31, 7, 30, 27, 25, 31, 6, 30, 10, 25, 24, 24, 26, 10];
const SPECKLES = [12, 13, 20, 11, 17, 19, 11, 20];

function trace(ctx: CanvasRenderingContext2D, points: readonly number[]): void {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
}

/** Sizes a canvas for the screen's pixel density and returns a context in CSS pixels. */
function setUpCanvas(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  return ctx;
}

/** Pre-renders a block so that each frame only has to copy it. */
function createSprite(paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  paint(setUpCanvas(canvas, CELL, CELL));
  return canvas;
}

function createStone(color: string): HTMLCanvasElement {
  return createSprite((ctx) => {
    const fill = (points: readonly number[], style: string) => {
      trace(ctx, points);
      ctx.fillStyle = style;
      ctx.fill();
    };
    fill(OUTLINE, color);
    fill(LIT_EDGE, 'rgb(255 255 255 / 0.3)');
    fill(SHADED_EDGE, 'rgb(0 0 0 / 0.3)');
    ctx.fillStyle = 'rgb(0 0 0 / 0.22)';
    for (let i = 0; i < SPECKLES.length; i += 2) ctx.fillRect(SPECKLES[i], SPECKLES[i + 1], 2, 2);
  });
}

/** The outline showing where the falling piece will land. */
function createGhost(color: string): HTMLCanvasElement {
  return createSprite((ctx) => {
    trace(ctx, OUTLINE);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.16;
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function spriteSet(create: (color: string) => HTMLCanvasElement): Record<PieceType, HTMLCanvasElement> {
  return Object.fromEntries(PIECE_TYPES.map((type) => [type, create(COLORS[type])])) as Record<
    PieceType,
    HTMLCanvasElement
  >;
}

function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

function describe(award: Award): string {
  return [
    award.backToBack && 'Back-to-back',
    [TSPIN_NAMES[award.tSpin], CLEAR_NAMES[award.lines]].filter(Boolean).join(' '),
    award.combo > 0 && `Combo ×${award.combo}`,
    award.perfectClear && 'Perfect clear',
    `+${award.points}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export class Renderer {
  private readonly stones = spriteSet(createStone);
  private readonly ghosts = spriteSet(createGhost);
  private readonly board: CanvasRenderingContext2D;
  private readonly hold: CanvasRenderingContext2D;
  private readonly next: CanvasRenderingContext2D;
  private readonly score: HTMLElement;
  private readonly level: HTMLElement;
  private readonly lines: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly overlayTitle: HTMLElement;
  private readonly overlayText: HTMLElement;
  private readonly callout: HTMLElement;
  private shownAward: Award | null = null;

  constructor(root: Document) {
    const element = <T extends HTMLElement = HTMLElement>(id: string) => root.getElementById(id) as T;
    const canvas = (id: string, width: number, height: number) =>
      setUpCanvas(element<HTMLCanvasElement>(id), width, height);

    const previewWidth = PREVIEW_COLS * PREVIEW_CELL;
    const slotHeight = PREVIEW_SLOT_ROWS * PREVIEW_CELL;
    this.board = canvas('board', COLS * CELL, (VISIBLE_ROWS + PEEK) * CELL);
    this.hold = canvas('hold', previewWidth, slotHeight);
    this.next = canvas('next', previewWidth, slotHeight * PREVIEW_COUNT);
    this.score = element('score');
    this.level = element('level');
    this.lines = element('lines');
    this.overlay = element('overlay');
    this.overlayTitle = element('overlay-title');
    this.overlayText = element('overlay-text');
    this.callout = element('callout');
  }

  draw(game: Game): void {
    this.drawBoard(game);
    this.drawPreviews(this.hold, game.held ? [game.held] : [], game.canHold ? 1 : 0.35);
    this.drawPreviews(this.next, game.queue, 1);
    setText(this.score, game.score.toLocaleString('en-US'));
    setText(this.level, String(game.level));
    setText(this.lines, String(game.lines));
    this.drawOverlay(game);
    this.announce(game.lastAward);
  }

  private drawBoard(game: Game): void {
    const ctx = this.board;
    const width = COLS * CELL;
    const height = (VISIBLE_ROWS + PEEK) * CELL;
    const top = (y: number) => (y - SKYLINE + PEEK) * CELL;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgb(255 255 255 / 0.05)';
    for (let x = 1; x < COLS; x++) ctx.fillRect(x * CELL, top(SKYLINE), 1, height);
    for (let y = SKYLINE + 1; y < ROWS; y++) ctx.fillRect(0, top(y), width, 1);
    ctx.fillStyle = 'rgb(255 255 255 / 0.25)';
    ctx.fillRect(0, top(SKYLINE), width, 1);

    for (let y = SKYLINE - 1; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const type = game.board.get(x, y);
        if (type) ctx.drawImage(this.stones[type], x * CELL, top(y), CELL, CELL);
      }
    }

    if (game.phase === 'over') return;
    const { type, rotation, x, y } = game.piece;
    const ghostY = game.ghostY();
    for (const [dx, dy] of SHAPES[type][rotation]) {
      ctx.drawImage(this.ghosts[type], (x + dx) * CELL, top(ghostY + dy), CELL, CELL);
    }
    for (const [dx, dy] of SHAPES[type][rotation]) {
      ctx.drawImage(this.stones[type], (x + dx) * CELL, top(y + dy), CELL, CELL);
    }
  }

  /** Draws pieces one below another, each centred in its slot. */
  private drawPreviews(ctx: CanvasRenderingContext2D, types: readonly PieceType[], alpha: number): void {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalAlpha = alpha;
    types.forEach((type, slot) => {
      const cells = SHAPES[type][0];
      const xs = cells.map(([x]) => x);
      const ys = cells.map(([, y]) => y);
      const left = (PREVIEW_COLS - 1 - Math.max(...xs) - Math.min(...xs)) / 2;
      const top = slot * PREVIEW_SLOT_ROWS + (PREVIEW_SLOT_ROWS - 1 - Math.max(...ys) - Math.min(...ys)) / 2;
      for (const [x, y] of cells) {
        ctx.drawImage(
          this.stones[type],
          (left + x) * PREVIEW_CELL,
          (top + y) * PREVIEW_CELL,
          PREVIEW_CELL,
          PREVIEW_CELL,
        );
      }
    });
  }

  private drawOverlay(game: Game): void {
    this.overlay.hidden = game.phase === 'playing';
    if (game.phase === 'paused') {
      setText(this.overlayTitle, 'Paused');
      setText(this.overlayText, 'Press P or Esc to resume');
    } else if (game.phase === 'over') {
      setText(this.overlayTitle, 'Game over');
      setText(this.overlayText, 'Press R to restart');
    }
  }

  /** Flashes a description of each new line clear or T-spin. */
  private announce(award: Award | null): void {
    if (award === this.shownAward) return;
    this.shownAward = award;
    this.callout.textContent = award ? describe(award) : '';
    if (award) {
      this.callout.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], 1400);
    }
  }
}
