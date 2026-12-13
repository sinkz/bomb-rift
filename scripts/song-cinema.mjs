// Build the cinema directly from the game sources. Vite library mode inlines
// assets (also the dynamic voice URLs), so a double click works offline.
import { build } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { CHAPTERS, VOICE_LINES } from '../src/story/script.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const file = resolve(root, 'shots/cancao/TODAS-AS-CENAS.html');
const output = await build({
  root, configFile:false, publicDir:false, logLevel:'warn',
  define:{'globalThis.localStorage':'undefined'},
  build:{
    target:'es2022', write:false, cssCodeSplit:false, reportCompressedSize:false,
    lib:{entry:resolve(root,'scripts/cinema/main.js'), formats:['es']},
    rolldownOptions:{
      // The intro imports the portrait tile helper from the atlas. Its
      // unrelated inventory and equipment artwork needn't ride along.
      treeshake:{moduleSideEffects:id=>!/[\\/](pixel-assets|pixel-art|refuge-art|skill-art)\.js$/.test(id)},
      output:{minify:true},
    },
  },
});
const files = (Array.isArray(output)?output:[output]).flatMap(o=>o.output);
const code = files.find(f=>f.type==='chunk')?.code;
const style = files.find(f=>f.fileName.endsWith('.css'))?.source;
if (!code || !style || files.length!==2) throw Error('Unexpected cinema files: '+files.map(f=>f.fileName).join(', '));
if (/\blocalStorage\b/.test(code)) throw Error('Cinema should be isolated from application storage');
for (const {id} of VOICE_LINES) for (const locale of ['pt','en']) {
  if (!code.includes(locale+'-'+id+'.mp3')) throw Error('Missing recording '+locale+'-'+id);
}
const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#06091b">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src data: blob:; font-src data:; worker-src blob:">
<title>BOMB RIFT · A última canção — Todas as cenas</title>
<style>${style}</style>
</head>
<body>
<main id="app" translate="no"></main>
<dialog id="library" aria-labelledby="library-title" translate="no"></dialog>
<noscript>Ative o JavaScript para assistir às cenas de Bomb Rift.</noscript>
<script type="module">${code.replace(/<\/script/gi,'<\\/script')}</script>
</body>
</html>`;
await mkdir(dirname(file),{recursive:true});
await writeFile(file,html);
console.log(`${file}\n${Object.keys(CHAPTERS).length} cenas · PT/EN · ${(Buffer.byteLength(html)/1024/1024).toFixed(1)} MiB`);
