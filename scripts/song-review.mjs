// Assemble a separate local-only theatre. No preview state, controls or test
// API are present in the Vite build, which remains identical to the game.
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { CAST, RIVALS, CHAPTERS, WORLDS } from '../src/story/script.js';
const root=new URL('../',import.meta.url);
const utf=file=>readFile(new URL(file,root),'utf8');
const data=async(file,type='image/webp')=> 'data:'+type+';base64,'+(await readFile(new URL(file,root),'base64'));
const folder='shots/cancao/';
const original=await utf('dist/BOMB-RIFT.html');
const tag='<script type="module">';
if(!original.includes(tag) || !original.includes('</body>'))throw Error('Build standalone first.');
const roles=[...RIVALS,[CHAPTERS.rematch.cues[0],CHAPTERS.rematchAgain.cues[0],CHAPTERS.rematchStill.cues[0],CHAPTERS.rematchBomb.cues[0]]];
const voices=await Promise.all(roles.map(async(lines,index)=>({
  name:CAST[index===12?14:index],
  lines:await Promise.all(lines.map(async({id,pt,en})=>({
    pt,en,ptTrack:await data('src/assets/song-voices/pt-'+id+'.mp3','audio/mpeg'),
    enTrack:await data('src/assets/song-voices/en-'+id+'.mp3','audio/mpeg'),
  }))),
})));
const view=await utf('scripts/song-review/view.html');
const css=await utf('scripts/song-review/view.css');
const run=await utf('scripts/song-review/launch.js');
const props={voices,seals:WORLDS,echoes:JSON.parse(await utf('scripts/song-review/echoes.json'))};
const art=await data('src/assets/song/duet.webp');
const zero=await data('src/assets/song/zero.webp');
const font=await data('src/assets/overdrive/title.webp');
const output=original.replace(tag,tag+'await window.reviewReady;')
  .replace('<title>BOMB RIFT — O último refúgio</title>','<title>BOMB RIFT · Ensaio de A Última Canção</title>')
  .replace('</body>',()=>`
    <style>${css}
      #soundcheck {--cover:url("${art}");--portrait:url("${zero}")}
    </style>
    ${view.replace('GAME_MARK',()=>font)}
    <script>(()=>{const library=${JSON.stringify(props)};${run}})()</script>
    </body>`);
await mkdir(new URL(folder,root),{recursive:true});
await writeFile(new URL(folder+'ENSAIO.html',root),output);
// Also give the refuge a direct, disposable preview with the same isolated save.
const echoes=output.replace('</body>',`<script>document.querySelector('#soundcheck [data-play=echoes]').click()</script></body>`);
await writeFile(new URL(folder+'ECOS.html',root),echoes);
console.log('Ensaio offline · '+roles.length+' rivais · '+folder+'ENSAIO.html · '+(Buffer.byteLength(output)/1048576).toFixed(1)+' MiB');
