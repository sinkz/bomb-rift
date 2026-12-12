import { fileURLToPath } from 'node:url';
import { join, dirname, extname } from 'node:path';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const read=file=>readFile(join(root,file));
const mime={'.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const encode=x=>JSON.stringify(x).replace(/</g,'\\u003c');
export const uri=async file=>'data:'+mime[extname(file)]+';base64,'+(await read(file)).toString('base64');
export const compress=async file=>gzipSync(await read(file),{level:9}).toString('base64');

// Keep the lab completely independent of the production build. Both studios
// can be sent as a single file and decode just the characters being viewed.
export async function portable({page,entry,style,files,output,name}) {
  const credits=await Promise.all(['three','lucide','@fontsource/dm-sans','@fontsource/barlow-condensed','@fontsource/oxanium']
    .map(async key=>({key,license:(await read('node_modules/'+key+'/LICENSE')).toString('utf8')})));
  const result=await build({
    root:join(root,'lab'),configFile:false,publicDir:false,logLevel:'error',
    build:{target:'es2022',write:false,minify:true,
      lib:{entry:join(root,entry),formats:['iife'],name}},
  });
  const js=result[0].output.find(part=>part.type==='chunk').code;
  let css=(await read(style)).toString('utf8');
  for (const [,path] of css.matchAll(/url\('([^']+)'\)/g)) {
    css=css.replace(path,await uri(join(dirname(style),path)));
  }
  const html=(await read(page)).toString('utf8')
    .replace(/<script id="file-mode">[\s\S]*?<\/script>/,'')
    .replace('./src/assets/overdrive/title.webp',await uri('src/assets/overdrive/title.webp'))
    .replace('<link rel="stylesheet" href="./'+style+'">',()=>'<style>'+css+'</style>')
    .replace('<!-- ARCHIVE -->',()=>'<script id="licenses" type="application/json">'+encode(credits)+'</script>\n'+
      '<script id="archive" type="application/json">'+encode(files)+'</script>')
    .replace('<script type="module" src="./'+entry+'"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
  if(!html.includes('id="archive"')||html.includes('src="./lab/')||html.includes('id="file-mode"')||html.includes('href="./lab/')){
    throw new Error('The gallery template changed. Check the embedded viewer.');
  }
  const path=join(root,'standalone',output);
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,html);
  console.log(path,(Buffer.byteLength(html)/1e6).toFixed(2)+' MB');
}
