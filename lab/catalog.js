import { SOLOS } from '../src/solo-score.js';

// A shared playhead makes the clips comparable without sharing any meshes.
export const cast = [
  ['morthos','Mórthos','O sino sem alma','ruins','Sinos de ferro',0xc799ff],
  ['vulkar','Vulkar','O coração da fornalha','forge','Riff vulcânico',0xff8950],
  ['nyxara','Nyxara','A rainha do vazio','abyss','Harpa abissal',0x55f9d8],
  ['briarok','Briarok','A flor devoradora','garden','Tambores de seiva',0xaeef5f],
  ['fulgra','Fulgra','O motor da tempestade','storm','Curto estéreo',0x6dbfff],
  ['nivor','Nivor','A fortaleza viva','frost','Órgão glacial',0x93d5ff]
].map(([key,name,title,world,track,color],index)=>{
  const {bpm,hits}=SOLOS[world];
  const bars=hits.join('');
  if(!/^x[.x]{31}$/.test(bars))throw Error('Compassos inválidos em '+key);
  const notes=Array.from(bars+bars,(mark,tick)=>mark==='x'?tick:-1).filter(i=>i>=0);
  return {index,key,name,title,world,track,bpm,color,notes};
});

// A pick crosses the strings on a note, then follows through before the
// return stroke. A long rest holds the pick at the edge of the strings.
export function phrasing(index,u){
  const {notes}=cast[index];
  const tick=(u%1)*64;
  const note=notes.findLastIndex(n=>n<=tick);
  const since=tick-notes[note],until=(notes[note+1]??64)-tick;
  const stroke=(note%2?-1:1)*Math.sin(Math.PI*.5*Math.min(1,since*2,until*2));
  return {stroke,note,progress:since/(since+until)};
}
export const takes = [
  ['Idle','Repouso',2.8],['Walk','Movimento',1.2],['Entrance','Entrada',1.68],
  ['Attack','Ataque',1.9],['Hurt','Dano',.82],['Stagger','Atordoado',2.4],
  ['Death','Derrota',1.8],['Solo','Solo',0],
  ['Strike','Golpe',1.6],['Escape','Fuga',3.2]
].map(([id,label,time])=>({id,label,time}));
export const hasInstrument=id=>id==='Solo'||id==='Strike';
export const arenaOnly=id=>id==='Strike'||id==='Escape';
export const contactTime=1;
export const duration=(id,i)=>id==='Solo'?960/cast[i].bpm:takes.find(a=>a.id===id).time;
export function frameCount(id,i){
  const seconds=duration(id,i);
  if(id==='Solo')return 64*Math.ceil(seconds*60/64);
  return Math.ceil(seconds*(arenaOnly(id)?60:36));
}
export const modelPath=(i,old=false)=>{
  const {key}=cast[i];
  return old?'guardian-review/'+key+'-manual-'+(i?'v1':'v2')+'.glb':'lab/models/'+key+'.glb';
};
export function musicPath(i,id='Solo'){
  const world=cast[i].world;
  if(id==='Strike')return 'src/assets/strikes/'+world+'.mp3';
  if(id==='Escape')return 'src/assets/voices/pt-exit-'+String(2+3*i).padStart(2,'0')+'.mp3';
  return id==='Solo'?'src/assets/solos/'+world+'.mp3':null;
}
