// A shared playhead makes the clips comparable without sharing any meshes.
export const cast = [
  ['morthos','Mórthos','O sino sem alma','ruins','Sinos de ferro',120,0xc799ff],
  ['vulkar','Vulkar','O coração da fornalha','forge','Riff vulcânico',150,0xff8950],
  ['nyxara','Nyxara','A rainha do vazio','abyss','Harpa abissal',132,0x55f9d8],
  ['briarok','Briarok','A flor devoradora','garden','Tambores de seiva',144,0xaeef5f],
  ['fulgra','Fulgra','O motor da tempestade','storm','Curto estéreo',160,0x6dbfff],
  ['nivor','Nivor','A fortaleza viva','frost','Órgão glacial',128,0x93d5ff]
].map(([key,name,title,world,track,bpm,color],index)=>({index,key,name,title,world,track,bpm,color}));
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
