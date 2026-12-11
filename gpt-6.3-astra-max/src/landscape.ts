const skies = [
  ['#0c1036', '#171951', '#292d7a', '#5349a7', '#9869c6', '#f593b1', '#ffc692'],
  ['#061333', '#0d2552', '#1d467d', '#3676a7', '#66acc5', '#efa7c1', '#ffcc98'],
  ['#170f3e', '#301a5d', '#58347d', '#984894', '#ec77a2', '#ff9c8b', '#ffd590'],
  ['#130c38', '#202065', '#433793', '#734ac7', '#9785dc', '#d999c9', '#ffc3a0'],
  ['#061333', '#132355', '#204687', '#3855ac', '#7977c4', '#b69cdd', '#ffced5'],
];

// One low-resolution painting per viewport. The animation loop never needs
// to redraw the scenery, even on high-density screens.
export function paintLandscape(canvas: HTMLCanvasElement, sky: number) {
  const h = canvas.height = 360;
  const w = canvas.width = Math.round(h * innerWidth / innerHeight);
  const ctx = canvas.getContext('2d')!;
  let seed = 724 + (sky - 1) * 47;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const int = (n: number) => Math.floor(random() * n);
  const { floor, round, abs, sin, sqrt, max, min } = Math;
  const gutter = document.getElementById('game')!.getBoundingClientRect().left * w / innerWidth;

  function rect(color: string, x: number, y: number, width = 1, height = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), round(width), round(height));
  }

  function gradient(y: number, bottom: number, colors: string[]) {
    const grad = ctx.createLinearGradient(0, y, 0, bottom);
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color));
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, w, bottom - y);
  }

  function glow(x: number, y: number, radius: number, color: string) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = grad;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function sparkle(x: number, y: number, radius: number, color: string) {
    glow(x, y, radius * 3, '#b8ccff59');
    rect(color, x - radius + 1, y, radius * 2 - 1);
    rect(color, x, y - radius, 1, radius * 2 + 1);
    rect('#ffffff', x, y);
  }

  gradient(0, 271, skies[(sky - 1) % skies.length]);
  for (let i = 0; i < w * 0.63; i++) {
    const x = int(w), y = int(211);
    const color = ['#d3d9ff66', '#8eacfbad', '#fff8ffac', '#d2adff80'][int(4)];
    const radius = random() < 0.07 ? int(2) + 2 : 0;
    if (w > 325 && abs(x - w / 2) < 108 && y < 44) continue;
    if (radius) sparkle(x, y, radius, '#fff3cf');
    else rect(color, x, y, 1, 1);
  }

  function meteor(x: number, y: number, length: number) {
    for (let i = 1; i < length; i++) {
      ctx.globalAlpha = (1 - i / length) ** 1.4;
      rect('#d7dcff', x + i, y - i * 0.46);
      if (i % 5 === 0) rect('#fffac3', x + i, y - i * 0.46 + 2);
    }
    ctx.globalAlpha = 1;
    sparkle(x, y, 2, '#fff4bd');
  }
  meteor(w * 0.79, 78, 42);
  meteor(w * 0.064, 117, 21);

  if (gutter >= 43 || w > 325) {
    const mx = gutter < 43 ? 26 : round(min(w * .142, gutter * .55));
    const my = gutter < 43 ? 24 : 66;
    glow(mx, my, 58, '#fac68840');
    glow(mx, my, 31, '#ffe6ad55');
    for (let y = -14; y <= 14; y++) {
      for (let x = -14; x <= 14; x++) {
        const d = x * x + y * y;
        if (d > 196 || (x - 6) ** 2 + (y + 5) ** 2 < 165) continue;
        rect(d > 172 ? '#ffd784' : d > 132 ? '#ffec9e' : '#fff6cb', mx + x, my + y);
      }
    }
    sparkle(mx + 12, my - 8, 3, '#ffe29b');
    sparkle(mx + 19, my - 14, 2, '#fff0d6');
  }

  // Scalloped banks with a bright rim and a few thin, broken wisps.
  function cloud(cx: number, base: number, width: number, height: number, colors: string[]) {
    const lobes = Array.from({ length: 12 }, () => {
      const x = random() * 1.8 - 0.9;
      const r = (0.25 + 0.8 * random()) * (1 - abs(x) * 0.8);
      return { x: round(cx + x * width), r: height * r };
    });
    let edge = 0;
    for (let i = -width; i <= width; i++) {
      const x = round(cx + i);
      const bulge = max(...lobes.map(l => sqrt(max(0, l.r ** 2 - ((x - l.x) * 0.8) ** 2))));
      if (i % 3 === 0) edge = int(3);
      const depth = round(bulge * 0.95 + 3 * (1 - abs(i / width)));
      if (depth < 1) continue;
      rect(colors[0], x, base - depth, 1, depth);
      const lit = floor(depth * 0.75) - edge;
      if (lit > 0) rect(colors[1], x, base - lit, 1, lit);
      const shadow = floor(depth * 0.36) + edge;
      if (shadow < depth) rect(colors[2], x, base - shadow, 1, shadow);
    }
    for (let j = 0; j < 20; j++) {
      const y = base + int(8) - 3;
      rect(colors[int(3)], cx + int(2 * width) - width - 8, y, 3 + int(24), 1 + int(2));
    }
  }
  const violet = ['#ae87e9', '#8765cb', '#6954b6'];
  const pink = ['#ffb3c5', '#e88fbe', '#c37ac2'];
  cloud(10, 160, 84, 37, violet);
  cloud(w - 18, 147, 66, 27, violet);
  cloud(w * 0.8, 177, 80, 18, violet);
  cloud(w * 0.19, 196, 60, 16, pink);
  cloud(w - 6, 211, 85, 47, pink);
  cloud(6, 216, 75, 38, pink);

  // Offset layers of jagged ridgelines, with the sunlit slopes facing in.
  function mountains(base: number, amplitude: number, shadow: string, light: string, phase: number) {
    let jitter = 0;
    for (let x = 0; x < w; x++) {
      const side = min(x, w - x);
      const p = side + (x < w / 2 ? phase : phase + 70);
      const peak = abs((p % 135) - 67) / 67;
      jitter = jitter * 0.84 + random() * 2.4 - 1.2;
      const top = round(base + amplitude * peak + sin(0.13 * p) * 4 + sin(0.35 * p) * 1.3 + jitter);
      rect(shadow, x, top, 1, 271 - top);
      const ridge = round(max(0, 1 - peak * 2.2) * (8 + 5 * sin(p * 0.48)) + jitter);
      if (p % 135 > 66 && ridge > 0) rect(light, x, top, 1, ridge);
    }
  }
  mountains(204, 39, '#8152a0', '#b670ab', 23);
  mountains(219, 35, '#533f90', '#74509d', 92);

  function fir(x: number, y: number, height: number, color: string, highlight: string) {
    const radius = height * (0.17 + random() * 0.115);
    rect(color, x, y - height, 1, height);
    for (let i = 1; i < height * 0.91; i++) {
      const tier = (i / height * 5.6) % 1;
      const reach = radius * (i / height) ** 0.83 * (0.48 + tier * 0.65);
      const left = floor(reach * (0.76 + random() * 0.51));
      const right = floor(reach * (0.76 + random() * 0.51));
      rect(color, x - left, y - height + i, left + right + 1);
      if (i % 3 && reach > 2) {
        const facing = x < w / 2 ? right : -left;
        rect(highlight, x + facing, y - height + i, 1 + floor(reach / 8));
      }
    }
  }

  function forest(base: number, wave: number, height: number, color: string, light: string) {
    for (let x = 0; x < w; x++) {
      const y = round(base + sin(x * 0.046 + wave) * wave + sin(x * 0.023) * 5);
      rect(color, x, y, 1, 272 - y);
      if (x % 2 === 0) fir(x, y + 2, 4 + int(height), color, light);
    }
  }
  forest(251, 8, 9, '#3a3278', '#504086');
  forest(261, 5, 14, '#282763', '#382e77');

  gradient(270, 360, ['#f68dbb', '#a065c0', '#57459e', '#2c2d71', '#151a48']);
  for (let i = 0; i < w * 1.6; i++) {
    const x = int(w), y = 270 + int(85);
    rect(random() > 0.5 ? '#361e754d' : '#ffd4df4a', x, y, 2 + int(18));
  }
  for (let side = 0; side < 2; side++) {
    const flip = (x: number) => side ? w - 1 - x : x;
    const bank = floor(w * (side ? 0.234 : 0.163));
    for (let x = bank; x > 0; x--) {
      const y = floor(275 - 17 * (1 - x / bank) + 2 * sin(x * 0.1));
      rect('#1a1b50', flip(x), y, 1, 280 - y);
      rect('#302166', flip(x), 280, 1, int(3));
      if (x % 5 === 0 && x < bank - 5) fir(flip(x), y + 3, 10 + int(27), '#1a1b50', '#292463');
    }
  }

  // Lamplight on the far shore.
  if (w >= 450) {
    const x = w - round(min(w * 0.162, gutter * .68)), y = 277;
    for (let i = 0; i < 39; i++) {
      const row = int(35);
      rect(i % 2 ? '#ffb578c4' : '#fe93a78c', x - 5 + int(13) - row / 6, 282 + row, 2 + int(6 + row / 4));
    }
    rect('#17183f', x - 13, y - 11, 33, 13);
    rect('#492754', x - 11, y - 12, 19, 12);
    rect('#281d4a', x + 12, y - 22, 4, 9);
    rect('#60417c', x + 11, y - 23, 6, 2);
    for (let i = 0; i < 13; i++) {
      rect('#12153d', x + i - 16, y - 12 - i, 32, 2);
      rect('#403068', x + i - 11, y - 12 - i, 26, 1);
      rect('#c574a8', x + i - 16, y - 12 - i, 3, 1);
      rect('#492754', x + i - 11, y - 12 - i, max(0, 19 - i * 2));
    }
    rect('#a36198', x - 4, y - 25, 19, 1);
    glow(x + 2, y - 6, 20, '#ff81484f');
    for (const [dx, dy] of [[-9, -9], [1, -9], [12, -9], [-4, -16]]) {
      rect('#e96c54', x + dx - 1, y + dy - 1, 6, 6);
      rect('#fff49a', x + dx, y + dy, 4, 4);
      rect('#ffb054', x + dx + 2, y + dy, 1, 4);
      rect('#ffb054', x + dx, y + dy + 2, 4);
    }
    for (let i = 0; i < 20; i++) {
      rect('#ffc7db42', x + 12 + sin(i / 3) * 2 + i * 0.38, y - 25 - i, 2 + int(3));
    }
  }

  for (let x = 0; x < w; x++) {
    const edge = min(x, w - x);
    const y = min(353, round(289 + edge * 0.52 + 6 * sin(x * 0.059)));
    rect('#0c1032', x, y, 1, h - y);
    if (x % 5 === 0 && y < 350) fir(x, y + 10, 12 + int(34), '#10133d', '#17194a');
  }
  for (const [fraction, top, height] of [
    [0.008, 147, 161], [0.055, 203, 127], [0.094, 243, 98], [0.155, 279, 87],
    [0.992, 173, 151], [0.938, 205, 132], [0.894, 258, 81], [0.814, 304, 70],
  ]) {
    if (w < 530 && fraction === .894) continue;
    fir(round(w * fraction), top + height, height, '#090e2b', '#151441');
  }
  for (let i = 0; i < w / 4; i++) {
    const x = int(w), y = 313 + int(48);
    if (min(x, w - x) > w / 4) continue;
    rect('#1b1b50', x, y, 1 + int(3), 2);
    if (i % 5 === 0) {
      glow(x, y, 5, '#ffb34266');
      rect('#ffe384', x, y);
    }
  }
}
