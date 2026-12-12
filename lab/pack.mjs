// Build a portable, single-file gallery, independent of the game build.
// All graphics, tracks, fonts, viewer code and license texts travel together.
import { fileURLToPath } from 'node:url';
import { dirname,join,extname } from 'node:path';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { cast,musicPath,modelPath } from './catalog.js';

const here=dirname(fileURLToPath(import.meta.url));
const root=dirname(here);
const read=file=>readFile(join(root,file));
const mime={'.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const encode=x=>JSON.stringify(x).replace(/</g,'\\u003c');
const uri=async file=>'data:'+mime[extname(file)]+';base64,'+(await read(file)).toString('base64');
const files={};
for(const {key,index} of cast){
  const portrait='lab/portraits/'+key+'.webp';
  files[portrait]=await uri(portrait);
  for(const id of ['Solo','Strike','Escape']){
    const track=musicPath(index,id);
    files[track]=await uri(track);
  }
  for(const old of [false,true]){
    const file=modelPath(index,old);
    const buffer=await read((old?'public/':'')+file);
    files[file]=gzipSync(buffer,{level:9}).toString('base64');
  }
}
const credits=await Promise.all(['three','lucide','@fontsource/dm-sans','@fontsource/barlow-condensed','@fontsource/oxanium']
  .map(async key=>({key,license:(await read('node_modules/'+key+'/LICENSE')).toString('utf8')})));
const result=await build({
  root:here,configFile:false,publicDir:false,logLevel:'error',
  build:{target:'es2022',write:false,minify:true,
    lib:{entry:join(here,'viewer.js'),formats:['iife'],name:'BombRiftModelLab'}},
});
const js=result[0].output.find(part=>part.type==='chunk').code;
let css=(await read('lab/lab.css')).toString('utf8');
for(const [,path] of css.matchAll(/url\('\.\.\/([^']+\.woff2)'\)/g)){
  css=css.replace('../'+path,await uri(path));
}
const html=(await read('GUARDIOES-LAB.html')).toString('utf8')
  .replace(/<script id="file-mode">[\s\S]*?<\/script>/,'')
  .replace('./src/assets/overdrive/title.webp',await uri('src/assets/overdrive/title.webp'))
  .replace('<link rel="stylesheet" href="./lab/lab.css">',()=>'<style>'+css+'</style>')
  .replace('<!-- ARCHIVE -->',()=>'<script id="licenses" type="application/json">'+encode(credits)+'</script>\n'+
    '<script id="archive" type="application/json">'+encode(files)+'</script>')
  .replace('<script type="module" src="./lab/viewer.js"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
if(!html.includes('id="archive"')||html.includes('src="./lab/')||html.includes('id="file-mode"')){
  throw new Error('The gallery template changed. Check the embedded viewer.');
}
const output=join(root,'standalone','MODELOS-3D.html');
await mkdir(dirname(output),{recursive:true});
await writeFile(output,html);
console.log(output,(Buffer.byteLength(html)/1e6).toFixed(2)+' MB');
