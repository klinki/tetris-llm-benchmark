// The scenery is painted once per viewport size, on a low-resolution pixel grid.
export function drawSky() {
  const canvas = document.querySelector<HTMLCanvasElement>('#sky')!;
  const h = canvas.height = 300;
  const w = canvas.width = Math.round(innerWidth / innerHeight * h);
  const c = canvas.getContext('2d')!;
  let seed = 253;
  function rand(n: number) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor(seed / 2147483647 * n);
  }
  let pixel = 1;
  function rect(color: string, x: number, y: number, width = 1, height = 1) {
    c.fillStyle = color;
    const left = Math.floor(x * pixel), top = Math.floor(y * pixel);
    c.fillRect(left, top, Math.floor((x + width) * pixel) - left, Math.floor((y + height) * pixel) - top);
  }
  const sky = c.createLinearGradient(0, 0, 0, 245);
  sky.addColorStop(0, '#397bec');
  sky.addColorStop(.33, '#55b6fd');
  sky.addColorStop(.68, '#8ee2fd');
  sky.addColorStop(1, '#fff3c9');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);

  for (let i = 0; i < w / 6; i++) {
    const x = rand(w), y = rand(150);
    rect('#ffffff88', x, y);
    if (!rand(5)) {
      rect('#ffffffca', x - 1, y, 3);
      rect('#ffffffca', x, y - 2, 1, 5);
    }
  }

  function puff(color: string, x: number, y: number, rx: number, ry: number) {
    for (let i = -ry; i <= ry; i++) {
      const r = Math.round(rx * Math.sqrt(1 - (i/ry)**2));
      rect(color, x - r, y + i, 2 * r);
    }
  }
  function cloud(x: number, y: number, scale: number) {
    c.save();
    c.translate(Math.round(x), y);
    pixel = scale;
    // Silhouettes, cool undersides and sunny edges.
    const lobes = [[-41,-5,9,5],[-31,-8,10,11],[-21,-12,13,12],[-9,-17,16,19],
      [4,-14,14,14],[18,-11,10,12],[26,-7,11,7],[38,-4,8,6]];
    for (const [a,b,r,s] of lobes) puff('#fffef6', a, b, r, s);
    rect('#fffef6', -48, -5, 96, 5);
    for (const [a,b,r,s] of lobes) puff('#dbf6ff', a + 3, b/2 - 1, r, Math.floor(s*.8));
    puff('#fffef6', 13, -9, 8, 6);
    puff('#fffef6', 5, -6, 8, 5);
    puff('#fffef6', -17, -8, 10, 4);
    puff('#dbf6ff', 14, -5, 8, 5);
    rect('#dbf6ff', -53, -3, 106, 4);
    for (const [a,b,r,s] of lobes) puff('#b5e5ff', a + 6, b/5, r, Math.floor(s*.44));
    rect('#b5e5ff', -43, 0, 97, 3);
    rect('#dbf6ff', 8, 0, 20, 2);
    rect('#eafaff', -60, 1, 25, 2);
    rect('#dbf6ff', -28, 6, 36, 1);
    rect('#dbf6ff', 29, 5, 11, 1);
    pixel = 1;
    c.restore();
  }

  for (let x = 14; x < w; x += 125) cloud(x, 105 + rand(30), 1);
  cloud(0, 86, 1.5);
  cloud(.21 * w, 53, .5);
  cloud(w - 26, 73, 1);
  cloud(.78 * w, 99, .5);
  for (let x = 0; x <= w + 62; x += 70) cloud(x, 172 + rand(22), 1 + .5 * rand(3));
  for (let i = 0; i < w/14; i++) {
    const y = 31 + rand(135);
    rect('#ecfcff91', rand(w), y, rand(18) + 2);
  }

  // Small flocks of birds.
  for (const [x, y] of [[.11*w,54],[.11*w+9,50],[.11*w+17,55],[w*.88,112],[w*.88+11,108]]) {
    rect('#3365b1', x, y, 2);
    rect('#3365b1', x+2, y+1, 2);
    rect('#3365b1', x+4, y, 2);
  }

  function peak(x: number, y: number, width: number) {
    let edge = 0;
    for (let i = 0; i < width; i++) {
      edge += rand(3)-1;
      const r = Math.floor(i*.85 + rand(3)/2);
      const mid = Math.floor(i*.18) + edge;
      rect('#7ac1ef', x-r, y+i, r + mid);
      rect('#5797e1', x+mid, y+i, r-mid);
      if (i < width*.42) {
        const snow = Math.max(0, Math.round((width * .42 - i) * .6));
        rect('#e5fbff', x-r, y+i, Math.min(r+mid, snow + rand(3)));
        rect('#c2eaff', x+mid, y+i, Math.min(r-mid, snow));
        if (i < width*.17) rect('#c2eaff', x+mid, y+i, r-mid);
      }
      if (i > width*.25) rect('#6caeee', x - r + 4, y+i, Math.floor(i/7));
    }
  }
  for (let x = -24; x < w+80; x += 62) peak(x, 150 + rand(48), 110);
  peak(Math.floor(w*.12), 149, 114);
  peak(Math.floor(w*.92), 141, 122);
  const mist = c.createLinearGradient(0, 170, 0, 243);
  mist.addColorStop(0, '#adf7ff00');
  mist.addColorStop(1, '#abf6ff');
  c.fillStyle = mist;
  c.fillRect(0, 170, w, 95);

  function fir(x: number, y: number, size: number, shadow: string, sun: string) {
    const trunk = Math.max(1, Math.floor(size/16));
    rect(shadow, x - trunk, y - Math.floor(size*.65), 2*trunk, Math.floor(size*.65));
    rect(shadow, x, y - size, 1, size);
    for (let i = 1; i < size * .94; i++) {
      const r = Math.floor(i * .15 + (i % Math.ceil(size/5)) * .39);
      rect(shadow, x - r, y - size + i, 2*r+1);
      rect(sun, x-r, y-size+i, Math.floor(r * .74) + rand(2));
    }
  }
  const layers = [
    ['#56b2cb','#69c9cf'], ['#308daf','#40acc0'],
    ['#1a658d','#288ca0'], ['#144772','#176780'],
  ];
  layers.forEach(([shade, light], i) => {
    for (let x = 0; x < w; x++) {
      const y = Math.floor(215 + i*25 + 13*Math.sin(x/47 + i*6) + 8*Math.sin(x/25 + i)
        - 24*Math.cos(x/w * Math.PI*2) + rand(3));
      rect(shade, x, y, 1, 300-y);
      if (!rand(i+2)) fir(x, y+3, 5 + rand(8+i*7), shade, light);
    }
  });
  fir(6, 291, 100, '#13345d', '#196579');
  fir(25, 290, 76, '#16436c', '#197783');
  fir(w-8, 289, 106, '#13345d', '#146078');
  fir(w-30, 291, 64, '#16436c', '#197783');

  for (let x = 0; x < w; x++) {
    const y = Math.floor(297 - 20 * Math.cos(x/w*Math.PI*2) + 4 * Math.sin(x/11) + rand(4));
    rect('#12345b', x, y, 1, 300-y);
    rect('#168174', x, y-2, 1, rand(13)+5);
    rect('#48be6b', x, y-2, 1, rand(6)+3);
    rect('#a6e76b', x, y-rand(3)-2, 1, 3);
    if (!rand(8)) {
      const top = y - 5 - rand(6);
      rect('#49bb68', x, top, 1, y-top);
      const petals = ['#fff8dd','#ff91a9','#ffce46'][rand(3)];
      rect(petals, x-1, top, 3);
      rect(petals, x, top-1, 1, 3);
      rect('#ffb32a', x, top);
    }
  }
}
