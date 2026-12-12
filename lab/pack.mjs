import { cast,musicPath,modelPath } from './catalog.js';
import { compress, portable, uri } from './portable.mjs';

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
    files[file]=await compress((old?'public/':'')+file);
  }
}
await portable({page:'GUARDIOES-LAB.html',entry:'lab/viewer.js',style:'lab/lab.css',files,
  name:'BombRiftModelLab',output:'MODELOS-3D.html'});
