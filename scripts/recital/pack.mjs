import {build} from 'vite';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {cast,modelPath,musicPath} from '../../lab/catalog.js';
import {compress,uri} from '../../lab/portable.mjs';
import {INSTRUMENTS} from '../../src/story/instruments.js';

const root=fileURLToPath(new URL('../../',import.meta.url));
const out=resolve(root,'shots/cancao/INSTRUMENTOS.html');
const archive={};
const before=process.argv.find(a=>a.startsWith('--before='))?.slice(9);
for (const {index:i,key,world} of cast) {
  archive[modelPath(i)]=await compress(modelPath(i));
  for(const path of [musicPath(i),'lab/portraits/'+key+'.webp','src/assets/song/'+world+'.webp']) archive[path]=await uri(path);
  if (before) archive['before/'+key]='data:image/jpeg;base64,'+await readFile(resolve(before,INSTRUMENTS[i]+'.jpg'),'base64');
}
const result=await build({
  root,configFile:false,publicDir:false,logLevel:'warn',define:{'globalThis.localStorage':'undefined'},
  build:{target:'es2022',write:false,cssCodeSplit:false,
    lib:{entry:resolve(root,'scripts/recital/stage.js'),formats:['es']},
    rolldownOptions:{output:{minify:true}}}
});
const files=(Array.isArray(result)?result:[result]).flatMap(r=>r.output);
if(files.length!==2)throw Error('Unexpected assets in the recital build');
const js=files.find(f=>f.type==='chunk').code;
const css=files.find(f=>f.fileName.endsWith('.css')).source;
const html=`<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; connect-src data: blob:; font-src data:; worker-src blob:">
<title>Bomb Rift · Os instrumentos dos guardiões</title>
<style>${css}</style></head>
<body><main translate="no"></main>
<script id="archive" type="application/json">${JSON.stringify(archive).replaceAll('<','\\u003c')}</script>
<script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script>
</body></html>`;
await mkdir(dirname(out),{recursive:true});
await writeFile(out,html);
console.log(out,(Buffer.byteLength(html)/1048576).toFixed(1)+' MiB');
