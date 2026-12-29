import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(root, 'dist');

await mkdir(dist, { recursive: true });
await Promise.all([
  copyFile(resolve(root, 'index.html'), resolve(dist, 'index.html')),
  copyFile(resolve(root, 'styles.css'), resolve(dist, 'styles.css')),
]);
