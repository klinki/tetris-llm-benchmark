import { Game, WIDTH, HEIGHT, pattern, shapes, type Kind } from './game.js';

type Context = CanvasRenderingContext2D;
const palettes: Record<Kind, string[]> = {
  crown:   ['#a94b1c', '#ec8626', '#ffbf32', '#ffdb4d', '#fff491'],
  shuttle: ['#126ca6', '#129fce', '#20d5ef', '#46e8fa', '#99fcff'],
  wing:    ['#10785e', '#12ac74', '#3eda88', '#63ed91', '#b4ffba'],
  stair:   ['#ab315b', '#d7375c', '#ff586d', '#ff7380', '#ffa9aa'],
  sail:    ['#a83f2b', '#e5612e', '#ff893f', '#ffa552', '#ffcf83'],
  kite:    ['#6031aa', '#8646dd', '#aa6dff', '#be87ff', '#e1b4ff'],
  boot:    ['#2544ac', '#3365db', '#498cff', '#62a1ff', '#9fcfff'],
};

function tile(ctx: Context, x: number, y: number, kind: Kind, star: boolean, ghost = false) {
  const [base, dark, face, light, top] = palettes[kind];
  function rect(color: string, a: number, b: number, w: number, h: number) {
    ctx.fillStyle = color;
    ctx.fillRect(x * 16 + a, y * 16 + b, w, h);
  }
  if (ghost) {
    rect(face + '25', 1, 1, 14, 14);
    const edge = light + 'bd';
    rect(edge, 2, 1, 12, 1);
    rect(edge, 2, 14, 12, 1);
    rect(edge, 1, 2, 1, 12);
    rect(edge, 14, 2, 1, 12);
    return;
  }
  rect(base, 1, 0, 14, 16);
  rect(base, 0, 1, 16, 14);
  rect(dark, 1, 1, 14, 13);
  rect(face, 1, 1, 13, 11);
  rect(light, 1, 1, 2, 11);
  rect(light, 3, 1, 10, 2);
  rect(top, 1, 0, 13, 1);
  rect(top, 0, 1, 1, 11);
  rect(top, 1, 1, 3, 3);
  rect('#fffde5', 2, 1, 3, 1);
  rect('#fffde5', 1, 2, 1, 3);
  rect(light, 13, 1, 2, 1);
  rect(dark, 13, 11, 1, 1);
  rect(face, 2, 12, 1, 1);
  rect(light, 4, 13, 8, 1);
  if (star) {
    const rows = ['....#....','...###...','#########','.#######.','..#####..','..#####..','.###.###.','.##...##.'];
    for (let i = 1; i >= 0; i--) {
      rows.forEach((row, b) => [...row].forEach((c, a) => {
        if (c === '#') rect(i ? '#e48521' : '#ffffde', a + 3, b + 3 + i, 1, 1);
      }));
    }
  }
}

function preview(canvas: HTMLCanvasElement, kind: Kind | null) {
  const label = kind ?? 'Empty';
  if (canvas.getAttribute('aria-label') === label) return;
  const ctx = canvas.getContext('2d')!;
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.setAttribute('aria-label', label);
  if (!kind) return;
  const scale = shapes[kind].length === 3 ? 2 : 2.5;
  ctx.translate((canvas.width - shapes[kind][0].length * scale * 16) / 2,
    (canvas.height - shapes[kind].length * scale * 16) / 2);
  ctx.scale(scale, scale);
  pattern(kind).forEach(b => tile(ctx, b.x, b.y, kind, b.star));
}

const field = document.querySelector<HTMLCanvasElement>('#field')!;
const ctx = field.getContext('2d')!;
const held = document.querySelector<HTMLCanvasElement>('#held')!;
const next = document.querySelectorAll<HTMLCanvasElement>('.next canvas');
const meter = document.querySelector('#meter')!;
for (let i = 0; i < 8; i++) meter.append(document.createElement('i'));

export function updateHud(game: Game, best: number) {
  function number(id: string, value: number, digits = 2) {
    document.getElementById(id)!.textContent = String(value).padStart(digits, '0');
  }
  number('score', game.score, 6);
  number('best', best, 6);
  number('level', game.level);
  number('lines', game.lines);
  [...meter.children].forEach((bar, i) => bar.classList.toggle('filled', i < game.lines % 8));
  document.getElementById('empty')!.hidden = !!game.held;
  preview(held, game.held);
  held.style.opacity = game.canHold ? '1' : '.55';
  next.forEach((canvas, i) => preview(canvas, game.queue[i]));
}

export function paint(game: Game, flash = 0) {
  ctx.setTransform(3, 0, 0, 3, 0, 0);
  const w = WIDTH * 16, h = HEIGHT * 16;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#111e40');
  bg.addColorStop(1, '#1b2b51');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#7799d321';
  for (let x = 16; x < w; x += 16) ctx.fillRect(x, 0, 2/3, h);
  for (let y = 16; y < h; y += 16) ctx.fillRect(0, y, w, 2/3);
  game.board.forEach((row, y) => row.forEach((block, x) => {
    if (block) tile(ctx, x, y, block.kind, block.star);
  }));
  if (game.phase !== 'over') {
    const { x, y, kind, rotation } = game.active;
    const floor = game.landingY;
    for (const b of pattern(kind, rotation)) tile(ctx, x + b.x, floor + b.y, kind, false, true);
    for (const b of pattern(kind, rotation)) tile(ctx, x + b.x, y + b.y, kind, b.star);
  }
  if (flash > 0) {
    ctx.fillStyle = 'rgba(255,249,190,' + flash + ')';
    game.lastClear.forEach(y => ctx.fillRect(0, y * 16, w, 16));
  }
}

// Draw the wordmark from a small bitmap alphabet with a stepped outline.
export function logo() {
  const canvas = document.querySelector<HTMLCanvasElement>('#logo')!;
  const ctx = canvas.getContext('2d')!;
  const font = {
    S: ['0111111','1111111','1100000','1111110','0111111','0000011','0000011','1111111','1111110'],
    K: ['1100011','1100111','1101110','1111100','1111000','1111100','1101110','1100111','1100011'],
    Y: ['1100011','1100011','1100011','1110111','0111110','0011100','0011100','0011100','0011100'],
    T: ['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100'],
    A: ['0111110','1111111','1100011','1100011','1111111','1111111','1100011','1100011','1100011'],
    C: ['0111111','1111111','1100000','1100000','1100000','1100000','1100000','1111111','0111111'],
  };
  canvas.width = 178;
  canvas.height = 28;
  const ink = '#13214b';
  for (const layer of [2, 1, 0]) {
    (['S','K','Y','S','T','A','C','K'] as const).forEach((letter, i) => {
      font[letter].forEach((row, y) => [...row].forEach((pixel, j) => {
        if (pixel === '0') return;
        const x = 23 + i * 16 + j * 2 + (i >= 3 ? 6 : 0);
        const v = 3 + y * 2;
        if (layer === 2) {
          ctx.fillStyle = ink;
          ctx.fillRect(x - 2, v - 2, 6, 11);
          ctx.fillRect(x - 3, v - 1, 8, 9);
        } else if (layer === 1) {
          ctx.fillStyle = i < 3 ? '#5084d3' : '#d87523';
          ctx.fillRect(x, v + 3, 2, 2);
        } else {
          ctx.fillStyle = i < 3 ? (y < 6 ? '#ffffff' : '#bdecff') :
            (y === 0 ? '#fff29b' : y < 6 ? '#ffda45' : '#ffae32');
          ctx.fillRect(x, v, 2, 2);
        }
      }));
    });
  }
  for (const x of [10, 168]) {
    ctx.fillStyle = '#fff6b4';
    ctx.fillRect(x - 1, 5, 2, 14);
    ctx.fillRect(x - 6, 11, 12, 2);
    ctx.fillStyle = '#ffdb43';
    ctx.fillRect(x - 3, 10, 6, 4);
    ctx.fillRect(x - 2, 8, 4, 8);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 1, 10, 2, 4);
    ctx.fillRect(x - 2, 11, 4, 2);
    ctx.fillRect(x + (x < 15 ? -8 : 6), 19, 2, 2);
  }
}
