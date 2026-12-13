import { CHAMPIONS } from './champions.js';
import { leapCounter } from './impact-moves.js';
import { perfectNearby } from './frenzy.js';
import { PHASE_LABELS } from './boss-mechanics.js';
import { SOLOS } from './solo-score.js';
import { local as L } from './story/assets.js';

// Project into the playable rectangle, leaving room for the arrowhead. A
// large enemy near the edge remains its own marker until its centre is gone.
export function rivalBeacon(position,width,height,insets={}) {
  const left=Math.min(insets.left||0,width*.08);
  const right=width-Math.min(insets.right||0,width*.08);
  const top=Math.min(insets.top||0,height*.3);
  const bottom=height-Math.min(insets.bottom||0,height*.3);
  if (position.x>=left && position.x<=right && position.y>=top && position.y<=bottom) return null;
  const x=(left+right)/2,y=(top+bottom)/2;
  const dx=position.x-x,dz=position.y-y;
  const pad=height<480?23:29;
  const k=Math.min((right-x-pad)/Math.abs(dx),(bottom-y-pad)/Math.abs(dz));
  return {x:x+k*dx,y:y+k*dz,angle:Math.atan2(dz,dx)};
}

export function encounterCast(game) {
  const b = game.finale;
  if (!b) return null;
  const champion = b === game.champion;
  let cast = null;
  for (const w of game.warnings) {
    if (!(w.duration > 0 && w.timer > 0) || !(champion ? w.champion === b.id : w.bossId === b.id)) continue;
    // Prioritize a threatening cast over a harmless arena change.
    if (!cast || (cast.damage === 0 && w.damage !== 0) ||
        ((cast.damage === 0) === (w.damage === 0) && w.timer < cast.timer)) cast = w;
  }
  return cast;
}

export function encounterSignal(game) {
  const b = game.finale;
  if (!b) return null;
  const champion = b === game.champion, cast = encounterCast(game);
  let action = game.stage.kind === 'chase' ? 'Reduza o guardião a 30% de vida' :
    champion ? 'Vença o campeão' : 'Exploda as âncoras';
  let hint = '', mode = 'hunt', leap = null;
  // A broken anchor can give an opening during the next wind-up.
  // Preserve the cast clock, but show the reward while stagger lasts.
  if (cast && !(b.stagger > 0)) {
    action = cast.technique || cast.name || 'Golpe preparando';
    mode = cast.damage === 0 ? 'rite' : 'cast';
    leap = leapCounter(game,cast);
    hint = mode === 'rite' ? 'Rito sem dano' : leap==='short' ? 'Pavio curto!' :
      leap==='wait' ? 'Espere o sinal' : leap && leap!=='full' ? 'Bomba no alvo' : 'Saia da marca';
    if (cast.strike) hint=cast.breach?'Evite as rachaduras':'Desvie do golpe';
    if (cast.response) hint='Cruze na esquiva';
    if (cast.solo) {
      const bar=cast.solo.bar;
      hint=(bar<2?'Onda ':'Mira ')+(bar+1)+'/4';
    }
    if (cast.response && cast.perfect) {
      mode='counter';
      hint='Eco devolvido';
    } else if (cast.solo && cast.perfect) {
      mode='counter';
      hint=cast.solo.echoes?'Eco 2/2':'Eco 1/2';
    } else if (leap==='armed') {
      mode='counter';
      hint='Salto bloqueado';
    } else if (leap!=='ready' && perfectNearby(cast, game.player)) {
      mode = 'dodge';
      hint = 'Esquive agora';
    }
  } else if (b.stagger > 0 || b.recovery > 0 && b.exposed > 0) {
    mode = 'open';
    action = b.stagger > 0 ? 'Atordoado' : 'Contra-ataque!';
    hint = b.stagger > 0 ? '+50% de dano' : `+${b.exposed} de dano`;
  }
  if (game.zero) {
    if (cast?.perfect) {mode='counter';hint=L('Nota devolvida','Note returned');}
    else if (cast?.mirrorSkill && mode==='cast') hint=L('Cópia · saia da marca','Copy · get clear');
    else if (!cast && b.recovery>0) {
      mode='open';action=L('Ataque agora!','Strike now!');
      hint=game.voice==='spark'?L('Dano em dobro','Double damage'):L('Solo encerrado','Solo ended');
    } else if(!cast) {
      action=L('Siga o ritmo','Follow the beat');
      hint=game.voice==='lume'?L('Lume · Escudo','Lume · Shield'):L('Faísca · Ataque','Spark · Attack');
    }
    return {action,hint,mode,cast,leap,title:game.biome.title,act:game.act};
  }
  return {
    action, hint, mode, cast, leap,
    title: champion ? (CHAMPIONS[game.biome.id]?.title || game.stage.name) : game.biome.title,
    act: cast?.solo ? 'Solo · '+SOLOS[cast.solo.world].bpm+' BPM' :
      cast?.reply ? 'Golpe 1/2' : cast?.response ? 'Eco 2/2' : champion ? 'Caçada' : PHASE_LABELS[b.phase || 1],
  };
}

export function stageClock(game) {
  if (game.phase === 'intermission') return { title:'', detail:'Fase concluída', mode:'cinematic' };
  if (game.phase === 'transition') return {
    title:'', detail:game.transition?.kind === 'flee' ? 'Guardião em fuga' : 'A fenda se abre', mode:'cinematic',
  };
  if (game.frenzy) return {
    title:'FRENESI', detail:game.frenzy.name, mode:'frenzy',
    remaining:Math.ceil(game.frenzy.timer), duration:game.frenzy.duration,
  };
  const t = Math.ceil(game.frenzyAt - game.elapsed);
  if (!game.frenzyPlayed && t > 0 && t <= 5)
    return { title:'FRENESI EM', detail:'Prepare a esquiva', mode:'alert', remaining:t, duration:5 };
  return { title:game.stage.kind === 'hunt' ? 'CAMPEÃO EM' : 'GUARDIÃO EM', detail:'SOBREVIVA À HORDA', mode:'horde' };
}
