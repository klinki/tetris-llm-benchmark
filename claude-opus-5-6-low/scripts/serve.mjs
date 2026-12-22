// Minimal static file server for local development.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';

const PORT = 8321;
const ROOT = new URL('../', import.meta.url);
const PUBLIC_PATH = /^\/(index\.html|style\.css|dist\/[\w-]+\.js)$/;
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

createServer(async (request, response) => {
  const requested = (request.url ?? '/').split('?')[0];
  const path = requested === '/' ? '/index.html' : requested;
  try {
    if (!PUBLIC_PATH.test(path)) throw new Error('Not a public file');
    const body = await readFile(new URL(`.${path}`, ROOT));
    response.writeHead(200, {
      'Content-Type': MIME_TYPES[extname(path)],
      'Cache-Control': 'no-cache',
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' });
    response.end('Not found');
  }
}).listen(PORT, 'localhost', () => console.log(`Tetris is running at http://localhost:${PORT}`));
