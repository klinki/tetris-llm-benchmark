import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', woff2: 'font/woff2', svg: 'image/svg+xml',
};

const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const file = path === '/' ? '/public/index.html' : path;
  const type = types[file.split('.').pop()];
  if (type && /^\/(public|dist)\/[\w.-]+$/.test(file)) {
    try {
      const body = await readFile(new URL('.' + file, import.meta.url));
      res.writeHead(200, { 'Content-Type': type });
      res.end(body);
      return;
    } catch { /* Missing asset */ }
  }
  res.writeHead(404).end('Not found');
});

server.listen(8321, '127.0.0.1', () => console.log('Sky Stack at http://localhost:8321'));
