// Minimal static file server for local play, using only Node's standard library.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname } from 'node:path';

const PORT = Number(process.env.PORT) || 8321;
const ROOT = new URL('../', import.meta.url);
// Only the game's own files are reachable, which also rules out path traversal.
const PUBLIC_FILES = /^(index\.html|styles\.css|dist\/[\w-]+\.js)$/;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

const server = createServer(async (request, response) => {
  const path = request.url.split('?')[0].slice(1) || 'index.html';
  try {
    if (!PUBLIC_FILES.test(path)) throw new Error('Not a public file');
    const body = await readFile(new URL(path, ROOT));
    response.writeHead(200, {
      'Content-Type': `${TYPES[extname(path)]}; charset=utf-8`,
      'Cache-Control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
});

server.listen(PORT, 'localhost', () => {
  console.log(`Drystack is running at http://localhost:${PORT}`);
});
