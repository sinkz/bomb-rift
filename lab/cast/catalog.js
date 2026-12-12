import { cast, modelPath, musicPath } from '../catalog.js';
import { ENEMY_NAMES, ENEMY_TACTICS, WORLDS } from '../../src/campaign.js';
import { CHAMPIONS, CHAMPION_KEYS } from '../../src/champions.js';
import { SOLOS } from '../../src/solo-score.js';
import { CRESTS } from '../../src/crests.js';
import { studyTip } from '../../src/study-cues.js';

const upper=s=>s[0]+s.slice(1).toLocaleLowerCase('pt-BR');
const voice=n=>'src/assets/voices/pt-'+String(n).padStart(2,'0')+'.mp3';
const horde=['slime','ember','beetle','wisp','spore','weaver','oracle','mimic'];
const moves=['Cerco','Investida','Marcha de ferro','Orbe da maré','Chuva de esporos','Teia','Cura em grupo','Emboscada'];
export const labels={Idle:'Repouso',Run:'Corrida',Walk:'Passos',Dash:'Esquiva',Plant:'Bomba',Block:'Escudo',Hurt:'Dano',
  Cheer:'Vitória',Salute:'Saudação',Death:'Derrota',Cast:'Preparo',Strike:'Golpe',Disguise:'Disfarce',
  Entrance:'Entrada',Attack:'Ataque',Leap:'Salto',Echo:'Eco',Stagger:'Atordoado',Solo:'Solo',Escape:'Fuga'};

export const groups=[
  {id:'hero',name:'Faísca',icon:'Helmet',items:CRESTS.map((crest,i)=>({
    id:'spark',name:'Faísca',role:'Herói do refúgio',color:crest.color,crest,
    badge:i===0?'Original':crest.name,move:i===0?'Capacete original':crest.name,
    tip:i===0?'Experimente as tinturas e os troféus. O seu inventário fica como estava.':
      'Vença '+crest.boss+' na fase '+crest.stage+' para usar este troféu no Refúgio.',
    clip:'Idle',link:i?'treino-'+crest.stage:'',index:i,
  }))},
  {id:'horde',name:'Horda',icon:'Bug',items:horde.map((id,i)=>({
    id,name:ENEMY_NAMES[id],badge:ENEMY_NAMES[id],index:i,
    ...ENEMY_TACTICS[id],move:moves[i],clip:'Idle'
  }))},
  {id:'minis',name:'Minichefes',icon:'Fist',items:WORLDS.map(({id,color},i)=>{
    const info=CHAMPIONS[id];
    return {id:CHAMPION_KEYS[id],index:i,color,name:upper(info.name),badge:upper(info.name),role:info.title,
      world:id,move:upper(info.echo),clip:'Echo',link:'eco-'+(i*3+1),
      line:info.line,tip:studyTip(id,'echo'),
      music:{Entrance:voice(3*i+1)}};
  })},
  {id:'cpp',name:'Guardiões',icon:'Crown',items:cast.map(({key,name,index,world,title,track})=>{
    const score=SOLOS[world],area=WORLDS[index];
    return {id:key,name,role:title,index,badge:name,world,color:area.color,move:track,clip:'Solo',
      line:area.quote,tip:score.instrument+' · '+score.bpm+' BPM',link:'solo-'+(index*3+2),
      music:{Entrance:voice(3*index+2),Solo:musicPath(index),Strike:musicPath(index,'Strike'),Escape:musicPath(index,'Escape')}};
  })},
];
for(const group of groups) for (const item of group.items) {
  item.kind=group.id;
  item.path=item.kind==='cpp'?modelPath(item.index):'src/assets/cast/'+item.id+'.glb';
}
export const portraits=groups.flatMap(g=>g.items);
export const findItem=(id,crest)=>portraits.find(m=>m.id===id && (!m.crest || !crest || m.crest.id===crest))||portraits[0];
export const roster=portraits.filter(m=>m.id!=='spark'||m.index===0);
