// Optional private viewing room. Keep this page and its five siblings
// together when copying the folder. Nothing from here enters the Vite build.
import { readFile,writeFile,stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root=new URL('../',import.meta.url);
const dir=new URL('shots/cancao/',root);
const page='ESTREIA.html';
const clips=['PROLOGO.mp4','RIVAIS.mp4','REVANCHE.mp4'];
const names=[...clips,'ENSAIO.html','BOMB-RIFT-3.html'];
const files=await Promise.all(names.map(name=>stat(new URL(name,dir))));
if(files.some(f=>!f.isFile() || !f.size))throw Error('Prepare the offline games and recordings first.');
const durations=clips.map(file=>{
  const seconds=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration',
    '-of','default=noprint_wrappers=1:nokey=1',file],{cwd:dir,encoding:'utf8'}));
  if(!Number.isFinite(seconds) || seconds<1)throw Error('Invalid clip '+file);
  return Math.round(seconds);
});
const assets={
  logo:'src/assets/overdrive/title.webp',
  hero:'src/assets/song/duet.webp',
  stage:'src/assets/song/forge.webp',
  flip:'src/assets/song/mirror.webp',
  sky:'src/assets/overdrive/sky.webp',
  headline:'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2',
  copy:'node_modules/@fontsource/barlow/files/barlow-latin-600-normal.woff2',
  label:'node_modules/@fontsource/oxanium/files/oxanium-latin-700-normal.woff2',
};
let html=await readFile(new URL('./song-review/screening.html',import.meta.url),'utf8');
for (const [key,path] of Object.entries(assets)){
  const mime=path.endsWith('woff2')?'font/woff2':'image/webp';
  const data=await readFile(new URL(path,root),'base64');
  html=html.replace('@@'+key+'@@',()=>'data:'+mime+';base64,'+data);
}
html=html.replace('@@lengths@@',JSON.stringify(durations));
if (html.includes('@@')) throw Error('Unresolved preview resources');
await writeFile(new URL(page,dir),html);
console.log('Sala de cinema · '+fileURLToPath(new URL(page,dir)));
if (process.argv.includes('--zip')) {
  const zip='A-ULTIMA-CANCAO.zip';
  const python=process.platform==='win32'?'python':'python3';
  execFileSync(python,['-m','zipfile','-c',zip,page,...names],{cwd:dir});
  execFileSync(python,['-m','zipfile','-t',zip],{cwd:dir});
  console.log('Cópia portátil verificada · '+fileURLToPath(new URL(zip,dir)));
}
