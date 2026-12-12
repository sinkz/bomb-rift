import { roster } from './catalog.js';
import { compress, portable, uri } from '../portable.mjs';

const files={};
for (const item of roster) {
  files[item.path]=await compress(item.path);
  for (const track of Object.values(item.music||{})) files[track]=await uri(track);
}
await portable({page:'ELENCO-LAB.html',entry:'lab/cast/viewer.js',style:'lab/cast/stage.css',files,
  name:'BombRiftCast',output:'ELENCO-3D.html'});
