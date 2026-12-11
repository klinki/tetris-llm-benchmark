import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  png: 'image/png',
};

createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const file = path === '/' ? 'index.html' : path.slice(1);
  const type = types[file.split('.').at(-1)];
  if (type && /^(dist\/)?[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file)) {
    const relative = file.startsWith('dist/') ? file : 'public/' + file;
    try {
      const body = await readFile(new URL(relative, import.meta.url));
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      res.end(body);
      return;
    } catch (error) {
      if (error.code !== 'ENOENT') console.error(error);
    }
  }
  res.writeHead(404).end('Not found');
}).listen(8321, '127.0.0.1', () => console.log('Starfall is running at http://localhost:8321'));
