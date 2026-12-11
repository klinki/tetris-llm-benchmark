// The wordmark is drawn on a small integer grid, including its stepped shadow.
const letters: Record<string, string> = {
  S: 'M2 0h10v3H4v2h6v1h2v6h-1v1h-1v1H0v-3h8V9H2V8H1V7H0V2h1V1h1Z',
  T: 'M0 0h12v4H8v10H4V4H0Z',
  A: 'M3 0h6v1h1v2h1v2h1v9H8v-3H4v3H0V5h1V3h1V1h1ZM5 3v2H4v3h4V5H7V3Z',
  R: 'M0 0h10v1h1v1h1v6h-2v2h1v2h1v2H7v-2H6v-2H4v4H0ZM4 3v4h4V3Z',
  F: 'M0 0h12v4H4v2h7v4H4v4H0Z',
  L: 'M0 0h4v10h7v4H0Z',
};

export function paintLogo(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const word = new Path2D();
  let x = 28;
  for (const letter of 'STARFALL') {
    word.addPath(new Path2D(letters[letter]), new DOMMatrix().translate(x, 2));
    x += letter === 'L' ? 13 : 14;
  }
  function layer(fill: string | CanvasGradient, x: number, y: number) {
    ctx.setTransform(1, 0, 0, 1, x, y);
    ctx.fillStyle = fill;
    ctx.fill(word, 'evenodd');
  }

  for (let x = -2; x <= 2; x++) {
    for (let y = -2; y <= 7; y++) layer('#0c0a2b', x, y);
  }
  layer('#48306d', 0, 5);
  layer('#9a3e57', 0, 4);
  layer('#e57537', 0, 3);
  layer('#ffa73a', 0, 2);
  layer('#ffbd45', 0, 1);

  // Keep the gaps in the letters readable even at phone sizes.
  ctx.save();
  ctx.resetTransform();
  ctx.beginPath();
  ctx.rect(0, 0, canvas.width, 15);
  ctx.clip();
  layer('#582149', 0, 3);
  layer('#9b3943', 0, 2);
  layer('#e07332', 0, 1);
  ctx.restore();

  const gold = ctx.createLinearGradient(0, 2, 0, 16);
  gold.addColorStop(0, '#fffacb');
  gold.addColorStop(.4, '#ffe888');
  gold.addColorStop(.41, '#ffdc69');
  gold.addColorStop(1, '#ffbd45');
  layer(gold, 0, 0);
  ctx.save();
  ctx.clip(word, 'evenodd');
  ctx.fillStyle = '#ffffeb';
  ctx.fillRect(0, 2, canvas.width, 1);
  ctx.restore();

  function flare(x: number, y: number, size: number) {
    for (let i = -size; i <= size; i++) {
      const span = i === 0 ? size - 1 : Math.floor((size * .42) / Math.abs(i));
      ctx.fillStyle = i < 1 ? '#fff1aa' : '#ffba45';
      ctx.fillRect(x - span, y + i, span * 2 + 1, 1);
    }
    ctx.fillStyle = '#fffdea';
    ctx.fillRect(x, y - 1, 1, 3);
  }
  flare(10, 12, 7);
  flare(19, 4, 3);
  flare(147, 6, 3);
  flare(156, 13, 7);
}
