// node check.mjs: is every demo in demos.json whole, and does every folder in demos/ have an entry?
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
const bad = [], list = JSON.parse(readFileSync('demos.json', 'utf8')), known = new Set(list.map(d => d.folder));
for (const d of list) {
  for (const k of ['folder', 'title', 'text', 'load', 'alt']) if (!d[k]) bad.push(`${d.folder || '?'}: demos.json has no "${k}"`);
  for (const f of ['index.html', 'finished.webp', 'finished-1200.webp', 'quads.webp', 'quads-1200.webp', 'share.jpg']) if (!existsSync(`demos/${d.folder}/${f}`)) bad.push(`demos/${d.folder}/${f} is missing`);
}
for (const f of readdirSync('demos')) if (!known.has(f)) bad.push(`demos/${f} is not in demos.json`);
let total = 0; for (const f of readdirSync('demos', { recursive: true, withFileTypes: true })) if (f.isFile()) { const p = `${f.parentPath}/${f.name}`, s = statSync(p).size; total += s; if (s > 50e6) bad.push(`${p} is ${(s / 1e6).toFixed(0)} MB; GitHub refuses files over 100`); }
console.log(bad.length ? bad.join('\n') : `${list.length} demo${list.length === 1 ? '' : 's'} whole, ${(total / 1e6).toFixed(1)} MB`); process.exit(bad.length ? 1 : 0);
