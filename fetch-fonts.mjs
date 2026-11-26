import { writeFileSync, mkdirSync } from 'node:fs';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const url = 'https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;900&family=Space+Grotesk:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500&display=swap';
const css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text();
mkdirSync('fonts', { recursive: true });
let out = css, i = 0;
const urls = [...css.matchAll(/url\((https:[^)]+\.woff2)\)/g)].map(m => m[1]);
for (const u of urls) {
  const name = `f${String(i++).padStart(2, '0')}.woff2`;
  const buf = Buffer.from(await (await fetch(u)).arrayBuffer());
  writeFileSync(`fonts/${name}`, buf);
  out = out.split(u).join(`./${name}`);
}
writeFileSync('fonts/fonts.css', out);
console.log(`saved ${i} font files`);