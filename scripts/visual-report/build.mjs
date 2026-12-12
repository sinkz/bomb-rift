/**
 * Rebuild the offline gallery with the current models, score and renderer.
 * Its captured frames are historical. Preserve them from the last report,
 * or replace the set from a prepared directory passed on the command line.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { stageFor, WORLDS } from '../../src/campaign.js';
import { challengerFor } from '../../src/champions.js';
import { OUTFITS } from '../../src/legacy.js';
import { bossKeyFor } from '../../src/boss-models.js';
import { SOLOS } from '../../src/solo-score.js';

const here=dirname(fileURLToPath(import.meta.url));
const root=join(here,'../..');
const read=(path)=>readFile(join(root,path));
const local=(path)=>readFile(join(here,path),'utf8');
const filename=join(root,'standalone/RELATORIO-VISUAL.html');
const toString=buffer=>buffer.toString('base64');
const encode=obj=>JSON.stringify(obj).replace(/</g,'\\u003c');
const types={'.webp':'image/webp','.mp4':'video/mp4','.mp3':'audio/mpeg','.gif':'image/gif','.woff2':'font/woff2'};
const data=async path=>`data:${types[extname(path)]};base64,${toString(await readFile(path))}`;
const media=process.argv[2];
const captured={};
const seq=n=>Array.from({length:n},(_,i)=>i);
const gifs=['abertura','bronzo','vulkar','horda','serac','nivor'];
const pairs=['beforehome','beforemap','beforetree','before-looks','beforeskill','afterskill','beforegame',
  'web-game','opening','village','atlas','tree','closet'];
const screens=['telAtlas','telSong','telBook','bestiary','atlasSolo','cuem-plant','fl390talents','fl390draft',
  'exact-ptdead390','fl390title','sky','logo','rift','spark','return',...seq(4).map(i=>'pulse'+i)];
const add=async (id,file=id+'.webp')=>{ captured[id]=await data(join(media,file)); };
if (media) {
  for (const id of [...pairs,...screens]) await add(id);
  for (const id of gifs) {
    await add(id,id+'.gif');
    await add(id+'Still',id+'.webp');
  }
  for (const i of seq(18)) await add('vs'+(i+1));
  for (const i of seq(6)) {
    const n=(i+1)*3;
    await add('face'+i);
    await add('pose'+i);
    for (const prefix of ['before','ink','film']) await add(prefix+n);
    await add('fight'+n,'fight'+n+'.mp4');
  }
  await add('rebound','rebound.mp4');
  for (const {id} of OUTFITS) for (const side of ['frente','perfil','costas','poses','dye']) await add(side+'-'+id);
} else {
  const prior=await readFile(filename,'utf8');
  const start='<script type="application/json" id="captures">';
  if(!prior.includes(start)) throw new Error('Informe a pasta com as capturas.');
  const index=prior.indexOf(start)+start.length;
  Object.assign(captured,JSON.parse(prior.slice(index,prior.indexOf('</script>',index))));
}
const worlds=[];
for(const [i,w] of WORLDS.entries()){
  const key=bossKeyFor(w.id);
  const version=key==='morthos'?'v2':'v1';
  const model=await read(`public/guardian-review/${key}-manual-${version}.glb`);
  const music=await data(join(root,'src/assets/solos',w.id+'.mp3'));
  const episodes=[];
  for (let j=1;j<=3;j++){
    const n=i*3+j, stage=stageFor(n), {name,title,line}=challengerFor(stage);
    const voice=await data(join(root,'src/assets/voices','pt-'+String(n).padStart(2,'0')+'.mp3'));
    episodes.push({n,name,title,line,stage:stage.name,voice});
  }
  const {bpm,hits,color,instrument}=SOLOS[w.id];
  worlds.push({id:w.id,key,n:i*3+3,area:w.name,boss:w.boss,
    bpm,hits,color,instrument,theme:w.color,music,model:toString(gzipSync(model,{level:9})),episodes});
}
const config={worlds,outfits:OUTFITS.map(({id,name,color,light})=>({id,name,color,light})),gifs};
const fonts=await Promise.all([
  ['barlow-condensed','900','italic'],['dm-sans','500','normal'],['dm-sans','700','normal']
].map(async ([key,weight,style])=>{
  const src=await data(join(root,'node_modules/@fontsource',key,'files',`${key}-latin-${weight}-${style}.woff2`));
  return `@font-face{font-family:${key};font-weight:${weight};font-style:${style};font-display:swap;src:url("${src}") format("woff2")}`;
}));
const credits=await Promise.all(['three','@fontsource/dm-sans','@fontsource/barlow-condensed']
  .map(async key=>(await read('node_modules/'+key+'/LICENSE')).toString('utf8')));
const buildResult=await build({
  root:here,configFile:false,publicDir:false,logLevel:'error',
  build:{target:'es2022',write:false,minify:true,
    lib:{entry:join(here,'report.js'),formats:['iife'],name:'BombRiftReport'},
  },
});
const bundle=buildResult[0].output.find(chunk=>chunk.type==='chunk').code;
const css=await local('report.css');
const html=(await local('report.html'))
  .replace('/* STYLE */',()=>fonts.join('\n')+'\n'+css)
  .replace('<!-- LICENSES -->',()=>'<script type="application/json" id="licenses">'+encode(credits)+'</script>')
  .replace('<!-- DATA -->',()=>'<script type="application/json" id="captures">'+encode(captured)+'</script>\n'+
    '<script type="application/json" id="cast">'+encode(config)+'</script>')
  .replace('/* VIEWER */',()=>bundle.replace(/<\/script/gi,'<\\/script'));
await mkdir(dirname(filename),{recursive:true});
await writeFile(filename,html);
console.log('Relatório visual offline',filename,(Buffer.byteLength(html)/1e6).toFixed(2)+' MB');
