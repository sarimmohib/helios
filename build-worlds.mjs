import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, 'worlds');
const dirs = readdirSync(root).filter(d => !d.startsWith('.'));

function run(cmd, args, cwd) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { cwd, shell: true, stdio: 'inherit' });
    p.on('exit', c => c === 0 ? res() : rej(new Error(`${cmd} ${args.join(' ')} exit ${c} in ${cwd}`)));
    p.on('error', rej);
  });
}

await Promise.all(dirs.map(async d => {
  const cwd = join(root, d);
  await run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error', '--legacy-peer-deps'], cwd);
  await run('node', ['node_modules/vite/bin/vite.js', 'build', '--base=./'], cwd);
  console.log('BUILT >>>', d);
}));
console.log('ALL WORLDS BUILT');
await run('node', [join(import.meta.dirname, 'patch-worlds.mjs')], import.meta.dirname);