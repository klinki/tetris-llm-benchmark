import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const [html, css] = await Promise.all([
  readFile(path.join(root, 'index.html'), 'utf8'),
  readFile(path.join(root, 'styles.css'), 'utf8'),
]);

// The root page loads scripts from dist/, whereas dist/index.html is self-contained.
const distHtml = html.replaceAll('./dist/', './');

await Promise.all([
  writeFile(path.join(dist, 'index.html'), distHtml),
  writeFile(path.join(dist, 'styles.css'), css),
]);
