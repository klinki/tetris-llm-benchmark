import { cpSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'dist');

mkdirSync(outDir, { recursive: true });

for (const file of ['index.html', 'style.css']) {
  cpSync(resolve(root, 'src', file), resolve(outDir, file));
}

console.log('Copied static assets to dist/');
