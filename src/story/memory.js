import { SKILLS } from '../skills.js';
import { ENDINGS, RIVALS, WORLDS } from './script.js';
import { addEcho, restoreEchoes } from './echo-history.js';

export const SONG_KEY = 'bomb-rift-song-v1';
export const VOICES = ['lume', 'spark'];
const count = n => Number.isSafeInteger(n) && n > 0 ? Math.min(n,99999) : 0;
const includes = (array,id) => Array.isArray(array) && array.includes(id);
const validSkills = SKILLS.filter(skill => skill.id !== 'heal');
export function savedBuild(levels) {
  return Object.fromEntries(validSkills
    .filter(({id}) => count(levels?.[id]))
    .map(({id,max}) => [id, Math.min(count(levels[id]),max)]));
}

// bestStage counts cleared stages, unlike bestRound (which includes deaths).
// Never infer a duel win from merely arriving in a new arena.
export function normalizeStory(data, bestStage=0) {
  const seals = WORLDS.filter((id,i) => count(bestStage) >= 3*(i+1) || includes(data?.seals,id));
  const complete = seals.length === WORLDS.length;
  const victories = complete ? count(data?.victories) : 0;
  const defeats = complete ? count(data?.defeats) : 0;
  const endings = ENDINGS.filter(id => (id === 'cycle' ? complete : victories) && includes(data?.endings,id));
  const retry = (id,unlocked) => {
    const record = data?.retries?.[id];
    const streak = unlocked ? Math.min(defeats,count(record?.streak)) : 0;
    return {streak,bomb:streak>0 && record?.bomb===true,noDash:streak>0 && record?.noDash===true};
  };
  const rivals = RIVALS.map((lines,role) => {
    const record = data?.rivals?.[role];
    const losses = count(record?.losses), wins = count(record?.wins);
    const streak = Math.min(losses,count(record?.streak));
    const pending = record?.pending === true && (streak > 0 || (wins > 0 && lines.length > 2));
    return { losses, wins, streak, pending, solo:streak>0 && record?.solo===true && lines.length>=4 };
  });
  return {
    version:1, arcade:data?.arcade === true, opened:data?.opened === true,
    seals, rivals, seen:seals.filter(id=>includes(data?.seen,id)), build:savedBuild(data?.build),
    voice:seals.includes('abyss') && VOICES.includes(data?.voice) ? data.voice : null,
    crossed:complete && data?.crossed === true,
    defeats, victories, echoes:restoreEchoes(data?.echoes,rivals,defeats),
    retries:{normal:retry('normal',complete),encore:retry('encore',endings.includes('duet'))},
    encoreWins:endings.includes('duet') ? Math.min(victories,count(data?.encoreWins)) : 0,
    endings, glow:endings.includes('duet') && data?.glow !== false,
  };
}

function read(storage) {
  for (const key of [SONG_KEY,SONG_KEY+'-backup']) {
    try {
      const data = JSON.parse(storage?.getItem(key) || 'null');
      if (data && typeof data === 'object' && !Array.isArray(data) && data.version === 1) return data;
    } catch { /* Try the previous generation before using the campaign record. */ }
  }
}
export const rivalRole = stage => WORLDS.indexOf(stage?.world?.id)*2 + Number(stage?.kind !== 'hunt');

export class SongMemory {
  constructor(storage, bestStage=0, warn=null) {
    this.storage = storage;
    this.warn = warn;
    this.bestStage = bestStage;
    const previous = read(storage);
    this.state = normalizeStory(previous,bestStage);
    this.previous = previous ? JSON.stringify(previous) : null;
    if (this.state.seals.length && this.state.seals.length !== previous?.seals?.length) this.save();
  }
  get complete() { return this.state.seals.length === WORLDS.length; }
  get restored() { return this.state.endings.includes('duet'); }
  // Rebase each operation on the latest persisted generation. A tab left on
  // the title screen must not erase an ending unlocked in another tab.
  sync() {
    const latest=read(this.storage);
    if (!latest) return;
    const raw=JSON.stringify(latest);
    if (this.previous===raw) return;
    const current=normalizeStory(latest,this.bestStage);
    const local=this.state;
    current.seals=WORLDS.filter(id=>current.seals.includes(id) || local.seals.includes(id));
    current.seen=current.seals.filter(id=>current.seen.includes(id) || local.seen.includes(id));
    current.endings=ENDINGS.filter(id=>current.endings.includes(id) || local.endings.includes(id));
    for (const key of ['victories','encoreWins','defeats']) current[key]=Math.max(local[key],current[key]);
    if(local.echoes.total>current.echoes.total) current.echoes=local.echoes;
    current.crossed ||= local.crossed;
    current.opened ||= local.opened;
    this.state=current;
    this.previous=raw;
  }
  save() {
    try {
      const next = JSON.stringify(this.state);
      if (this.previous === next) return;
      if (this.previous) {
        try { this.storage.setItem(SONG_KEY+'-backup',this.previous); } catch { /* Prefer the current save. */ }
      }
      this.storage.setItem(SONG_KEY,next);
      this.previous = next;
    } catch {
      if (!this.warned) this.warn?.();
      this.warned=true;
    }
  }
  setMode(arcade) { this.sync(); this.state.arcade = !!arcade; this.save(); }
  open() { this.sync(); this.state.opened = true; this.save(); }
  // A veteran can own a seal from a pre-story save without ever having
  // seen its chapter. Don't make them erase their progress for a first play.
  unseen(game) {
    if (game.practice || !game.resultClaimed || !game.result?.victory ||
        game.stage.kind!=='duel' || game.result.outcome!=='slain') return null;
    const id=game.stage.world.id;
    return this.state.seals.includes(id) && !this.state.seen.includes(id) ? id : null;
  }
  seen(id) {
    this.sync();
    if (!this.state.seals.includes(id) || this.state.seen.includes(id)) return;
    this.state.seen.push(id);
    this.save();
  }
  tune(id) {
    this.sync();
    if (!VOICES.includes(id) || !this.state.seals.includes('abyss')) return false;
    this.state.voice = id;
    this.save();
    return true;
  }
  // Called only after the real game accepted a result. Boss and champion are
  // different narrators. A boss that fled did not lose the final duel.
  settle(game) {
    if (game.practice || game.zero || !game.result || !game.resultClaimed || this.lastResult === game.result) return;
    this.sync();
    this.lastResult = game.result;
    const {stage, result} = game;
    const role = rivalRole(stage);
    const record = this.state.rivals[role];
    if (!record) return;
    const hunt = stage.kind === 'hunt';
    if (this.expedition !== game.expedition) {
      this.expedition=game.expedition;
      this.choices={};
    }
    if (result.victory) {
      this.choices ||= {};
      for (const [id,n] of Object.entries(savedBuild(game.skillLevels))) this.choices[id]=(this.choices[id]||0)+n;
    }
    if (!result.victory) {
      if (!game.fatalSource) return; // Quit through the pause menu.
      addEcho(this.state.echoes,game.round,game.fatalSource,game.fatalMove,game.player?.outfit);
      if (game.fatalSource === (hunt ? 'champion' : 'boss')) {
        record.losses++;
        record.streak++;
        record.pending = true;
        record.solo = !hunt && game.fatalMove==='solo';
      }
      this.save();
      return;
    }
    const duel = stage.kind === 'duel' && result.outcome === 'slain';
    if (!duel && !(hunt && result.outcome === 'champion')) return;
    record.wins++;
    record.pending = duel;
    record.streak = 0;
    record.solo=false;
    const id = stage.world.id;
    const earned = duel && !this.state.seals.includes(id);
    if (earned) this.state.seals.push(id);
    if (duel && id === 'frost') {
      // Runs reset skills at each stage. Pick the three most chosen over
      // the *whole* expedition before capping each to a legal skill level.
      this.state.build = savedBuild(Object.fromEntries(Object.entries(this.choices)
        .sort((a,b)=>b[1]-a[1]).slice(0,3)));
    }
    this.save();
    return earned ? id : null;
  }
  rival(stage, consume=false) {
    this.sync();
    if (this.state.arcade) return null;
    const role = rivalRole(stage);
    const record = this.state.rivals[role];
    if (!record?.pending) return null;
    const variant=record.solo && record.streak%2===1 ? 3 : record.streak ? (record.streak-1)%2 : 2;
    const line = RIVALS[role][variant];
    if (consume) { record.pending = false; this.save(); }
    return {...line,streak:record.streak};
  }
  cross() {
    this.sync();
    if (!this.complete) return false;
    this.state.crossed = true;
    if (!this.state.voice) this.state.voice = 'lume';
    this.save();
    return true;
  }
  resolveZero(won, encore=false, cause=null, dashes=null, outfit='ember') {
    this.sync();
    if (!this.complete || !this.state.crossed || (encore && !this.restored)) return;
    const run=this.state.retries[encore?'encore':'normal'];
    run.streak=won ? 0 : run.streak+1;
    run.bomb=!won && cause==='bomba';
    run.noDash=!won && !run.bomb && dashes===0;
    if (won) {
      this.state.victories++;
      if (encore) this.state.encoreWins++;
    } else {
      this.state.defeats++;
      addEcho(this.state.echoes,encore ? 20 : 19,cause,null,outfit);
    }
    this.save();
  }
  end(id) {
    this.sync();
    if (!this.complete || !ENDINGS.includes(id) || (id !== 'cycle' && !this.state.victories)) return false;
    if (!this.state.endings.includes(id)) {
      this.state.endings.push(id);
      if (id === 'duet') this.state.glow = true;
      this.save();
    }
    return true;
  }
  toggleGlow() {
    this.sync();
    if (this.restored) {
      this.state.glow = !this.state.glow;
      this.save();
    }
  }
}
