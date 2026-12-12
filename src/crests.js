import { WORLDS, STAGES_PER_WORLD } from './campaign.js';

// The highest cleared stage is already persisted. Derive ownership from
// that record so a veteran gets credit without replaying the campaign.
export const CRESTS=[
  {id:'classic',name:'Capacete original',stage:0,index:0,color:'#ffae35'},
  ...WORLDS.map((w,i)=>({
    id:w.id,boss:w.boss,index:i+1,stage:(i+1)*STAGES_PER_WORLD,color:w.color,
    name:['Carrilhão','Chama dupla','Nadadeiras','Rosa silvestre','Voltagem','Coroa de gelo'][i],
  })),
];
export const crestFor=id=>CRESTS.find(c=>c.id===id);
export const ownsCrest=(meta,id)=>(meta.bestStage || 0)>=(crestFor(id)?.stage ?? Infinity);

export function wearCrest(meta,id) {
  if (!ownsCrest(meta,id) || meta.crest===id) return false;
  meta.crest=id;
  return true;
}
