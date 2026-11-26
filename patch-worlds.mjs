import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, 'worlds');
// built code references these assets by root-absolute paths; make them relative
// so they resolve under each subpath mount (/terre/, /photography/, ...)
const fixes = [
  ['.../src/assets/images/', './src/assets/images/'],
  ['../src/assets/images/', './src/assets/images/'],
  ['/assets/aistudio/', './assets/aistudio/']
];
let patched = 0;
for (const d of readdirSync(root)) {
  const assets = join(root, d, 'dist', 'assets');
  if (!existsSync(assets)) continue;
  for (const f of readdirSync(assets)) {
    if (!f.endsWith('.js')) continue;
    const p = join(assets, f);
    let src = readFileSync(p, 'utf8');
    let changed = false;
    for (const [from, to] of fixes) {
      if (src.includes(from)) { src = src.split(from).join(to); changed = true; }
    }
    if (changed) { writeFileSync(p, src); patched++; console.log('patched', d, f); }
  }
}
console.log('PATCHED FILES:', patched);