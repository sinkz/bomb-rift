import { roster } from './catalog.js';
import { compress, portable, uri } from '../portable.mjs';
import { readFile } from 'node:fs/promises';

// The playable page is the archive of the films, just as it is for the
// guardian report. Regenerate the application from a clean clone without
// requiring the uncompressed audio or the local capture environment.
async function films() {
  const page=new URL('../../standalone/ELENCO-3D.html',import.meta.url);
  if(!process.argv.includes('--refresh')) {
    const html=await readFile(page,'utf8').catch(e=>{if(e.code!=='ENOENT')throw e;});
    if(html) {
      const tag='<script id="archive" type="application/json">';
      const i=html.indexOf(tag);
      if(i!==-1) {
        const archive=JSON.parse(html.slice(i+tag.length,html.indexOf('</script>',i)));
        if(archive.reels)return archive.reels;
      }
    }
  }
  const folder=new URL('../../shots/encore/reels/',import.meta.url);
  const cues=JSON.parse(await readFile(new URL('cues.json',folder),'utf8'));
  for (const [id,track] of Object.entries(cues)) {
    track.src='data:video/mp4;base64,'+await readFile(new URL(id+'.mp4',folder),'base64');
    track.poster='data:image/webp;base64,'+await readFile(new URL(id+'.webp',folder),'base64');
  }
  return cues;
}

const files={reels:await films()};
for (const item of roster) {
  if (item.kind==='horde'&&(!files.reels[item.id]?.src?.startsWith('data:video/mp4;base64,')||
      !files.reels[item.id].poster?.startsWith('data:image/webp;base64,'))) {
    throw Error('Falta o vídeo de '+item.id);
  }
  files[item.path]=await compress(item.path);
  for (const track of Object.values(item.music||{})) files[track]=await uri(track);
}
await portable({page:'ELENCO-LAB.html',entry:'lab/cast/viewer.js',style:'lab/cast/stage.css',files,
  name:'BombRiftCast',output:'ELENCO-3D.html'});
