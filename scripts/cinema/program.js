import { CHAPTERS, RIVALS, WORLDS, CAST } from '../../src/story/script.js';
import { local as L, lang } from '../../src/story/assets.js';
import { labelFor } from '../../src/story/cinema.js';
import { stageFor } from '../../src/campaign.js';
import { challengerFor } from '../../src/champions.js';
import { t } from '../../src/i18n.js';

export const pad = n => String(n).padStart(2, '0');

// An anthology, including mutually exclusive outcomes. Keep the two other
// endings beside the decision that leads to them, so the encore closes the show.
export const story = [
  'opening', ...WORLDS, 'cycle', 'crossing',
  'rematch', 'rematchBomb', 'rematchAgain', 'rematchStill',
  'cadence', 'quiet', 'duet', 'coffee', 'encore', 'third',
];
export const storyArt = id => ({
  opening:'duet', cycle:'embers', crossing:'mirror', rematch:'zero', rematchBomb:'zero',
  rematchAgain:'zero', rematchStill:'zero', cadence:'lastnote', duet:'dawn', coffee:'duet', encore:'zero',
})[id] || id;
export const title = id => CHAPTERS[id].title[lang()];
export const duration = id => Math.round(CHAPTERS[id].cues.reduce((s, c) => s + c.seconds, 0));
export const chapter = id => ({
  cycle:L('Final I · Mais uma volta','Ending I · One more turn'),
  crossing:L('Duelo secreto', 'Secret duel'),
  rematch:L('Revanche · Primeira queda','Rematch · First fall'),
  rematchBomb:L('Revanche · Própria bomba','Rematch · Own bomb'),
  rematchAgain:L('Revanche · Segunda queda','Rematch · Second fall'),
  rematchStill:L('Revanche · Sem esquivar','Rematch · No dash'),
  cadence:L('Depois do duelo','After the duel'),
  quiet:L('Final II · Quebrar a caixa','Ending II · Break the box'),
  duet:L('Final III · Chamar Lume','Ending III · Call Lume'),
  encore:L('Duelo extra','Bonus duel'),
})[id] || labelFor(id);

export function cast() {
  return RIVALS.map((lines, role) => {
    const world = Math.floor(role / 2), guardian = role % 2 === 1;
    const start = world * 3 + 1;
    const stage = stageFor(start + Number(guardian));
    const intro = (s, label, exit = false) => ({
      id:(exit?'exit-':'') + pad(s.number), role, label, stage:s, exit,
      line:t(exit ? s.world.fleeLine : challengerFor(s).line),
    });
    const clips = guardian ? [
      intro(stage, L('Perseguição','Chase')),
      intro(stage, L('Fala de fuga','Retreat line'), true),
      intro(stageFor(start+2), L('Duelo final','Final duel')),
    ] : [intro(stage, L('Minichefe','Miniboss'))];
    const labels = [L('Primeira derrota','First defeat'), L('Segunda derrota','Second defeat'),
      L('Depois de vencer','After a win'), L('Queda no solo','Lost to a solo')];
    lines.forEach((line, i) => clips.push({
      id:line.id, role, label:labels[i], stage, line:line[lang()],
      memory:{...line, streak:[1,2,0,1][i]},
    }));
    return {role, world, guardian, clips, name:CAST[role], place:t(stage.world.name),
      subtitle:t(challengerFor(stage).title), color:stage.world.color};
  });
}

// The cinema skips battles. These are the only forks that determine which
// film rolls next. The playable ending supplies the silent shot itself.
export function afterFilm(id) {
  if (id === 'abyss') return 'tune';
  if (id === 'frost') return 'gate';
  if (id === 'crossing') return 'cadence';
  if (id === 'cadence') return 'decision';
  if (id === 'coffee') return 'bonus';
  if (['third','cycle','quiet'].includes(id)) return null;
  return story[story.indexOf(id) + 1];
}
