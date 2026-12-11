import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const port = 8321;
const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
};

createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (!/^(index\.html|style\.css|star\.svg|starlit\.ttf|dist\/[\w-]+\.js)$/.test(file)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL(file, import.meta.url));
    res.writeHead(200, {
      'Content-Type': types[file.split('.').pop()],
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, () => console.log(`Starfall is running at http://localhost:${port}`));
