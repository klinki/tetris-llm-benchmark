import { cells, type Kind } from './pieces.js';

// Shadow, lower bevel, face, upper bevel, glint.
const colors: Record<Kind, string[]> = {
  I: ['#0e698f', '#129ec7', '#25d9eb', '#75f8fb', '#caffff'],
  O: ['#a65a25', '#eb9226', '#ffca37', '#ffe875', '#fffab6'],
  T: ['#682698', '#9c46d3', '#bf69ed', '#de9aff', '#f9d5ff'],
  S: ['#147464', '#15ad77', '#43df91', '#86f8b2', '#d2ffce'],
  Z: ['#9e2a56', '#d63c5c', '#ff5f79', '#ff94a0', '#ffe0ce'],
  J: ['#2d389c', '#365cd8', '#5185ff', '#85b3ff', '#c6e7ff'],
  L: ['#aa3e2f', '#e66328', '#ff903b', '#ffbb65', '#ffebaf'],
};

export function block(ctx: CanvasRenderingContext2D, kind: Kind, x: number, y: number, size: number, ghost = false) {
  const [shadow, shade, face, light, shine] = colors[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  if (ghost) {
    ctx.fillStyle = face + '35';
    ctx.fillRect(.5, .5, 15, 15);
    ctx.strokeStyle = light + 'c0';
    ctx.lineWidth = .85;
    ctx.strokeRect(1, 1, 14, 14);
  } else {
    ctx.fillStyle = shadow;
    ctx.fillRect(.45, .45, 15.1, 15.1);
    ctx.fillStyle = light;
    ctx.fillRect(.5, .5, 15, 12);
    ctx.fillRect(1, 12, 1.5, 2);
    ctx.fillStyle = shade;
    ctx.fillRect(2, 2, 13.5, 12);
    ctx.fillStyle = face;
    ctx.fillRect(2, 2, 11.6, 10.1);
    ctx.fillStyle = shine;
    ctx.fillRect(1.5, 1, 4, 1.2);
    ctx.fillRect(1, 2, 1.2, 2);
  }
  ctx.restore();
}

const star = [
  '......#......',
  '.....###.....',
  '.....###.....',
  '....#####....',
  '#############',
  '.###########.',
  '..#########..',
  '...#######...',
  '...#######...',
  '..#########..',
  '..###...###..',
  '..#.......#..',
];

export function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, unit: number, lit: boolean) {
  ctx.save();
  ctx.translate(Math.round(cx - 6.5 * unit), cy - 6 * unit);
  ctx.scale(unit, unit);
  for (const outline of [true, false]) {
    star.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        if (outline) {
          ctx.fillStyle = lit ? '#5d2d49' : '#7975b3';
          ctx.fillRect(x - 1, y - 1, 3, 3);
        } else {
          const gold = y > 8 ? '#ffa640' : y <= 4 ? '#fff292' : '#ffda4b';
          ctx.fillStyle = lit ? gold : '#282550';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }
  ctx.restore();
}

export function preview(canvas: HTMLCanvasElement, kind: Kind | null) {
  const ctx = canvas.getContext('2d')!;
  const cx = canvas.width / 2, cy = canvas.height / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.setAttribute('aria-label', kind ? kind + ' piece' : 'Empty');
  if (!kind) {
    ctx.fillStyle = '#69649e';
    ctx.fillRect(cx - 12, cy - 2, 24, 4);
    return;
  }
  const shape = cells(kind);
  const midX = (Math.min(...shape.map(([x]) => x)) + Math.max(...shape.map(([x]) => x)) + 1) / 2;
  const midY = kind === 'I' ? 1.5 : 1;
  for (const [x, y] of shape) block(ctx, kind, cx + (x - midX) * 32, cy + (y - midY) * 32, 32);
}
