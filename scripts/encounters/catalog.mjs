import { WORLDS, stageFor } from '../../src/campaign.js';
import { CHAMPIONS, CHAMPION_KEYS } from '../../src/champions.js';
import { SOLOS } from '../../src/solo-score.js';
import { studyMoves, patternDiagram } from '../../src/study-patterns.js';
import { cast } from '../../lab/catalog.js';

// The same ordering and frame boundaries as mix.py. No hand-timed combat cues.
export const billing=['forge','ruins','abyss','garden','storm','frost','cards'];
export const takes=['solo','strike','duel','champion'];
const title=name=>name[0]+name.slice(1).toLocaleLowerCase('pt-BR');
const at=(log,type,n=0)=>{
  const e=log.filter(e=>e.type===type)[n];
  if(!e) throw Error('Evento ausente '+type+' #'+n);
  return e;
};
const hint=({name,tip,cells,origin,after})=>({name,tip,diagram:patternDiagram({cells,origin,after})});
const pc=({frames,fps})=>{
  if(fps!==30||!(frames>0)) throw Error('Vídeo inválido');
  return frames/fps;
};
function skills({cards}) {
  const log=cards.log, duration=pc(cards);
  const reroll=at(log,'reroll').t;
  const gold=log.find(e=>e.type==='upgrade'&&e.t>reroll).t;
  const awaken=at(log,'mastery').t;
  const part=(from,label,sub,name,tip,crest,points)=>({
    from,label,sub,hint:{name,tip,crest},points
  });
  return {id:'cards',name:'Poderes',tone:'#ffda60',area:'Habilidades',duration,
    title:'Da escolha à maestria',index:6,chapters:[
      part(0,'Primeira mão','Escolha comum','O primeiro nível',
        'Cada escolha dura até o fim da partida. Guarde a troca para quando precisar de uma combinação específica.',0,
        [['Subiu de nível',0],['Três opções',at(log,'upgrade').t]]),
      part(reroll,'Rara e épica','Nova oferta','Égide de cristal',
        'A luz azul anuncia as raras e a violeta marca a épica. Aqui, a Égide dá um escudo que volta a cada recarga.',2,
        [['Troca',reroll],['Cartas abertas',reroll+.57],['Escolher escudo',at(log,'skill').t-.28]]),
      part(gold,'Lendária','Despertar','Pólvora instável',
        'O dourado anuncia a escolha que desperta a maestria. Ela chega no quinto nível, ou no quarto com o juramento mantido.',5,
        [['Revelação',gold],['Brilho dourado',gold+.55],['Escolher',awaken-.36]]),
      part(awaken,'Sol azul','Maestria em ação','Sol azul',
        'O pavio acende e a explosão muda de cor. A maestria da Pólvora instável acrescenta mais dois pontos de dano.',3,
        [['Despertar',awaken],['Bomba',at(log,'bomb').t],['Explosão',at(log,'bomb').t+1.87]])
    ]};
}

export function program(id,recordings) {
  if(id==='cards')return skills(recordings);
  const {name,key,index}=cast.find(c=>c.world===id);
  const w=WORLDS[index], score=SOLOS[id], mini=CHAMPIONS[id];
  const chase=3*index+2;
  const moves=studyMoves({stage:stageFor(chase+1),world:id});
  const solo=moves.find(m=>m.solo),strike=moves.find(m=>m.strike),leap=moves.find(m=>m.pursuit);
  const finisher=moves.find(m=>m.signature);
  const echo=studyMoves({stage:stageFor(chase-1),world:id,tip:mini.tip}).find(m=>m.echo);
  let duration=0;
  const chapters=takes.map(kind=>{
    const info=recordings[id+'-'+kind],log=info.log,from=duration;
    if(info.world!==id||info.kind!==kind)throw Error('Cena incorreta '+kind+' '+id);
    if(!info.spark || info.actor!==(kind==='champion'?CHAMPION_KEYS[id]:key))
      throw Error('Modelo incorreto em '+id+' '+kind);
    duration+=pc(info);
    const e=(type,n)=>at(log,type,n);
    const t=(type,n)=>from+e(type,n).t;
    const caption=(actor,line,event='voice')=>({
      actor,line,start:t(event),end:Math.min(duration,t(event)+e(event).seconds)
    });
    const common={from,kind,stage:info.stage,link:'treino-'+info.stage};
    switch(kind) {
    case 'solo':
      return {...common,label:title(solo.name),sub:'Entrada e solo',link:'solo-'+chase,
        soloAt:t('soloStart'),
        hint:hint(solo),caption:caption(name,w.quote),
        points:[['Voz',from],['Solo',t('soloStart')-.19],['Ondas',t('wave')-.35],
          ['Mira',t('wave',1)], [e('wave',3).reflected?'Rebote':'Onda final',t('wave',3)-.48]],
        sequence:solo.sequence.map((cells,i)=>({
          time:i?t('wave',i-1):from,diagram:patternDiagram({cells})
        }))};
    case 'strike':
      return {...common,label:'Golpe e fuga',sub:'Perseguição',link:'golpe-'+chase,
        swingAt:t('warning'),impactAt:t('instrumentHit'),leaveAt:t('bossFlee'),
        caption:caption(name,w.fleeLine,'exitVoice'),hint:hint(strike),leap:{...hint(leap),time:t('pursuit')-.15},
        points:[['Pilar',t('instrumentHit')-.59],['Salto',t('pursuit')-.15],
          ['Bomba',t('bomb')-.14],['Contra-ataque',t('counter')-.39],['Fuga',t('bossFlee')-.14]]};
    case 'duel':
      if(finisher.name!==e('bossSignature').name)throw Error('Assinatura não confere em '+id);
      return {...common,label:title(finisher.name),sub:'Duelo final',
        signatureAt:t('bossSignature'),
        caption:caption(name,w.grudgeLine),hint:hint(finisher),
        points:[['Arena',from],['Revanche',t('bossEntrance')],['Entrada',t('entrance')],
          ['Especial',t('bossSignature')-.15],['Impacto',t('bossImpact')-.4]]};
    case 'champion': {
      const returned=log.some(e=>e.type==='bossStagger');
      return {...common,label:title(mini.name),sub:'Minichefe',link:'eco-'+info.stage,
        key:info.actor,call:t('warning'),slam:t('slam'),reply:t('reply'),returned,
        caption:caption(title(mini.name),mini.line),hint:hint(echo),
        leap:{...hint({name:echo.name,cells:echo.after,tip:returned?
          'Atravesse a segunda marca nos últimos 0,45 s para devolver o Eco. O minichefe fica atordoado por 2 s.':
          'Fique fora do vermelho e ataque depois da segunda pancada. Cada acerto causa 1 ponto de dano extra durante a recuperação.'}),time:t('slam')},
        points:[['Voz',from],['Aviso',t('warning')-.12],['Salto',t('air')-.13],
          ['Queda',t('slam')-.27],[returned?'Devolver':'Eco',t('reply')-.68]]};
    }
    }
  });
  return {id,index,key,name,area:w.name,title:w.title,tone:w.color,instrument:score.instrument,
    bpm:score.bpm,duration,chapters};
}
