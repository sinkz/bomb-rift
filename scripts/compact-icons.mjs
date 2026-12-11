// Optional art preparation, independent from Vite. Keep the 1254 px source
// images for review and export a lossless WebP at the other UI icons' resolution.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../src/assets/pixel/', import.meta.url));
const names = ['mark-oath', 'talent-dash', 'sigil-empty', 'sigil-estouro', 'sigil-ferrao',
  'sigil-ancora', 'sigil-sangria', 'sigil-fenda', 'sigil-brasa-fria'];
mkdirSync(new URL('../src/assets/pixel/compact/', import.meta.url), { recursive:true });
for (const name of names) {
  const source = name + '.webp', target = 'compact/' + source;
  execFileSync('magick', [source, '-filter', 'Lanczos', '-resize', '384x384>', '-strip',
    '-define', 'webp:lossless=true', '-define', 'webp:method=6', target], { cwd });
  const src = new URL('../src/assets/pixel/' + source, import.meta.url);
  const bytes = readFileSync(new URL('../src/assets/pixel/' + target, import.meta.url));
  if (bytes.toString('ascii', 12, 16) !== 'VP8L' || bytes.length >= statSync(src).size)
    throw Error('Unexpected icon format or size for ' + name);
  console.log(name, statSync(src).size, '→', bytes.length);
}
