// Minimal static server for local play; no dependencies.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 8321;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

/** Only the page, its stylesheet and the compiled scripts are public. */
function resolvePath(url) {
  const path = normalize(new URL(url, 'http://localhost').pathname).replaceAll('\\', '/');
  if (path === '/') return join(ROOT, 'index.html');
  const allowed = path === '/index.html' || path === '/styles.css' || path.startsWith('/dist/');
  return allowed ? join(ROOT, path) : null;
}

createServer(async (request, response) => {
  try {
    const file = resolvePath(request.url ?? '/');
    if (!file) throw new Error('Not public');
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' });
    response.end('Not found');
  }
}).listen(PORT, 'localhost', () => {
  console.log(`Stackfall is running at http://localhost:${PORT}`);
});
