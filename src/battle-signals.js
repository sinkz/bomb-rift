import { perfectNearby } from './frenzy.js';
import { PHASE_LABELS } from './boss-mechanics.js';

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
  let hint = '', mode = 'hunt';
  // A broken anchor can give an opening during the next wind-up.
  // Preserve the cast clock, but show the reward while stagger lasts.
  if (cast && !(b.stagger > 0)) {
    action = cast.name || 'Golpe preparando';
    mode = cast.damage === 0 ? 'rite' : 'cast';
    hint = mode === 'rite' ? 'Rito sem dano' : 'Saia da marca';
    if (perfectNearby(cast, game.player)) {
      mode = 'dodge';
      hint = 'Esquive agora';
    }
  } else if (b.stagger > 0 || b.recovery > 0 && b.exposed > 0) {
    mode = 'open';
    action = b.stagger > 0 ? 'Atordoado' : 'Contra-ataque!';
    hint = b.stagger > 0 ? '+50% de dano' : `+${b.exposed} de dano`;
  }
  return {
    action, hint, mode, cast,
    title: champion ? game.stage.name : game.biome.title,
    act: champion ? 'Caçada' : PHASE_LABELS[b.phase || 1],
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
