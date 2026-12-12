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
  ['Death','Derrota',1.8],['Solo','Solo',0]
].map(([id,label,time])=>({id,label,time}));
export const duration=(id,i)=>id==='Solo'?960/cast[i].bpm:takes.find(a=>a.id===id).time;
export const modelPath=(i,old=false)=>{
  const {key}=cast[i];
  return old?'guardian-review/'+key+'-manual-'+(i?'v1':'v2')+'.glb':'lab/models/'+key+'.glb';
};
export const musicPath=i=>'src/assets/solos/'+cast[i].world+'.mp3';
