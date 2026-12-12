import {readFile, writeFile, mkdir, access} from 'node:fs/promises';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import { Play, StepBack, StepForward, Repeat, ListVideo, ChevronRight, Volume2,
  Crosshair, Swords, Boxes, ScanLine, Music2, Film, Gamepad2, Pause, Radio,
  Clapperboard, AudioLines, CircleHelp, Sparkles, RotateCcw, Captions, Shirt } from 'lucide';
import {billing,takes,program} from './catalog.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const root=join(here,'../..');
const output=join(root,'standalone/ENCONTROS.html');
const screen=join(root,'shots/encore/screen'), media=join(screen,'../media');
const preview=process.argv.includes('--preview');
const exists=path=>access(path).then(()=>true,()=>false);
const refresh=preview||process.argv.includes('--refresh')||!(await exists(output));
const prior=refresh?null:await readFile(output,'utf8');
const text=name=>readFile(join(here,name),'utf8');
const uri=async (path,type='image/webp')=>'data:'+type+';base64,'+await readFile(path,'base64');
const game=name=>uri(join(root,'src/assets/overdrive',name+'.webp'));
const font=async(family,weight,style='normal')=>{
  const path=join(root,'node_modules/@fontsource',family,'files',family+'-latin-'+weight+'-'+style+'.woff2');
  return '@font-face{font-family:'+family+';font-style:'+style+';font-weight:'+weight+
    ';font-display:swap;src:url('+await uri(path,'font/woff2')+') format("woff2")}';
};
const tag=(id,data,type='application/json')=>'<script id="'+id+'" type="'+type+'">'+data+'</script>';
const json=(id,obj)=>tag(id,JSON.stringify(obj).replace(/</g,'\\u003c'));
function preserved(id) {
  const i=prior.indexOf('<script id="'+id+'"');
  const from=prior.indexOf('>',i)+1, end=prior.indexOf('</script>',from);
  if(i<0||end<=from)throw Error('Captura ausente em ENCONTROS.html. Use --refresh com os arquivos de shots/encore.');
  return prior.slice(from,end);
}

// Preserve the original images, event tracks and films when only the viewer
// changes. A fresh checkout can rebuild without the raw recordings.
async function captureAssets(){
  const logs={},portraits={},frames={};
  for(const id of billing) {
    const names=id==='cards'?[id]:takes.map(kind=>id+'-'+kind);
    for(const name of names)logs[name]=JSON.parse(await readFile(join(media,name+'.json'),'utf8'));
    if(id!=='cards')portraits[id]=await uri(join(media,id+'-cover.webp'));
    const keys=id==='cards'?[0,1,2,3].map(i=>'cards-'+i):names;
    frames[id]=await Promise.all(keys.map(k=>uri(join(screen,k+'.webp'))));
  }
  return {logs,portraits,frames};
}
const archive=refresh?await captureAssets():JSON.parse(preserved('archive'));
const films=[];
for(const id of billing) {
  if(preview) { await access(join(screen,id+'.mp4')); continue; }
  const content=refresh?await readFile(join(screen,id+'.mp4'),'base64'):preserved('film-'+id);
  if(content.length<1024)throw Error('Falta a gravação de '+id);
  films.push(tag('film-'+id,content,'application/octet-stream'));
}
const roster=billing.map(id=>program(id,archive.logs));
const faces=await game('guardians');
const fonts=await Promise.all([font('barlow-condensed',900,'italic'),font('dm-sans',600),font('dm-sans',800)]);
const css=fonts.join('\n')+'\n:root{--sky:url('+await game('sky')+');--faces:url('+faces+
  ');--crests:url('+await game('skill-crests')+')}\n'+await text('report.css');
const licenses=await Promise.all(['lucide','@fontsource/barlow-condensed','@fontsource/dm-sans'].map(
  key=>readFile(join(root,'node_modules',key,'LICENSE'),'utf8')));
const icons={Play,StepBack,StepForward,Repeat,ListVideo,ChevronRight,Volume2,Crosshair,Swords,Boxes,
  ScanLine,Music2,Film,Gamepad2,Pause,Radio,Clapperboard,AudioLines,CircleHelp,Sparkles,RotateCcw,Captions,Shirt};
const icon=name=>{
  if(!icons[name])throw Error('Ícone desconhecido '+name);
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+
    icons[name].map(([tag,attr])=>'<'+tag+' '+Object.entries(attr)
      .map(([key,val])=>key+'="'+val+'"').join(' ')+'/>').join('')+'</svg>';
};
const logo=await game('title');
const js=await text('report.js');
const template=(await text('report.html')).replace(/\{\{icon:(\w+)\}\}/g,(_,name)=>icon(name))
  .replace('{{logo}}',()=>logo).replace('/* STYLE */',()=>css)
  .replace('/* PLAYER */',()=>js.replace(/<\/script/gi,'<\\/script'))
  .replace('<!-- DATA -->',()=>[json('credits',licenses),json('archive',archive),json('lineup',{preview,roster}),...films].join('\n'));
const dest=preview?join(screen,'preview.html'):output;
const size=Buffer.byteLength(template);
if(size>100*1024*1024)throw Error('O arquivo excede 100 MiB. Ajuste mix.py --rate antes de publicar.');
await mkdir(dirname(dest),{recursive:true});
await writeFile(dest,template);
console.log(dest+' / '+(size/1048576).toFixed(2)+' MiB / '+roster.reduce((s,r)=>s+r.duration,0).toFixed(1)+' s');
