import { Music, THEMES } from './music.js';
import { RecordedMusic } from './recorded-music.js';
import { Effects } from './sound-effects.js';
import { SoloAudio, liveSolo } from './solo-audio.js';
import { InstrumentAudio } from './instrument-audio.js';
import { SOLOS } from './solo-score.js';
import { mirrorStrike, SongScore, ZERO_BPM } from './story/score.js';
import { WORLDS } from './story/script.js';

const volume = value => Math.min(1, Math.max(0, value));
const hasOwnSound = new Set(['bomb','dash','sigil','start','pause','resume','taunt','reroll','buy-life','abandon']);
const back = new Set(['home','close-modal','world-map','next-round']);
const quietPhases = new Set(['paused','upgrade']);

export class Sound {
  constructor({ refugeTracks = [] } = {}) {
    this.refugeTracks = refugeTracks; this.refugeTrack = refugeTracks[0]?.id || '';
    this.songCamp = true;
    this.enabled = true; this.musicEnabled = true;
    this.volume = .42; this.effectsVolume = .8; this.muted = false; this.ctx = null;
    try {
      const p = JSON.parse(localStorage.getItem('bomb-rift-audio-v1') || '{}');
      if (typeof p.effects === 'boolean') this.enabled = p.effects;
      if (typeof p.music === 'boolean') this.musicEnabled = p.music;
      if (Number.isFinite(p.volume)) this.volume = volume(p.volume);
      if (Number.isFinite(p.effectsVolume)) this.effectsVolume = volume(p.effectsVolume);
      if (p.refugeTrack === '' || refugeTracks.some(track => track.id === p.refugeTrack)) this.refugeTrack = p.refugeTrack;
      this.songCamp = typeof p.songCamp==='boolean' ? p.songCamp : !('refugeTrack' in p);
    } catch { /* Defaults also work when storage is disabled. */ }
  }
  save() {
    try {
      localStorage.setItem('bomb-rift-audio-v1', JSON.stringify({
        effects: this.enabled, music: this.musicEnabled, volume: this.volume,
        effectsVolume: this.effectsVolume, refugeTrack: this.refugeTrack, songCamp:this.songCamp,
      }));
    } catch { /* Private browsing may disable storage. */ }
  }
  // Suspended contexts can already decode the refuge track before autoplay.
  prepare() {
    if (this.ctx) return this.ctx;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    const ctx = this.ctx = new Context();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -7; limiter.knee.value = 5; limiter.ratio.value = 14;
    limiter.attack.value = .003; limiter.release.value = .17;
    const trim = ctx.createGain();
    trim.gain.value = .75; limiter.connect(trim); trim.connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(limiter);
    this.musicGate = ctx.createGain(); this.musicGate.gain.value = 0; this.musicGate.connect(limiter);
    this.dialogueDuck = ctx.createGain(); this.dialogueDuck.connect(this.musicGate);
    this.duck = ctx.createGain(); this.duck.connect(this.dialogueDuck);
    const bed=ctx.createGain(); bed.connect(this.duck);
    this.music = new Music(ctx, bed);
    this.song = new SongScore(ctx, this.duck, this.master);
    this.solos = new SoloAudio(ctx, this.duck, bed);
    this.instruments = new InstrumentAudio(ctx, this.master);
    this.effects = new Effects(ctx, this.master, (level, hold) => this.dipMusic(level, hold));
    if (this.refugeTracks.length) {
      this.recorded = new RecordedMusic(ctx, bed, this.refugeTracks);
      this.recorded.select(this.refugeTrack);
    }
    ctx.addEventListener?.('statechange', () => { this.running = ctx.state === 'running'; });
    return ctx;
  }
  prefetch() {
    this.prepare();
    if (this.musicEnabled && this.refugeTrack) this.recorded?.load();
  }
  init() {
    this.prefetch();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().then(() => { this.running = true; }).catch(() => {});
    else this.running = this.ctx.state === 'running';
  }
  get ready() { return this.ctx?.state === 'running'; }
  dialogue(active) {
    if (!this.dialogueDuck) return;
    const gain = this.dialogueDuck.gain, now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(active ? .25 : 1, now, active ? .019 : .17);
  }
  // This short dip leaves both the saved slider and the pause mix untouched.
  dipMusic(level, hold) {
    const now = this.ctx.currentTime, gain = this.duck.gain;
    this.recoverAt = Math.max(now + hold, this.recoverAt || 0);
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(Math.min(level, gain.value), now, .014);
    gain.setTargetAtTime(1, this.recoverAt, .16);
  }
  play(name, event) {
    if (!this.enabled || !this.effectsVolume || this.muted || !this.ready || document.hidden) return;
    if (name==='campEcho') return this.song.echo(event);
    if (name==='arena' || name==='map' || name==='bossFlee' || name==='bossDefeated') this.instruments.stop();
    if (name==='instrumentHit' && this.instruments.play(event)) return;
    if (name==='mirrorMark') this.instruments.load(WORLDS[event.motif]);
    if (name==='bossImpact' && event.move==='mirror' && this.instruments.play(mirrorStrike(event.motif,event.time))) {
      return this.effects.play(name,{...event,recorded:true});
    }
    this.effects.play(name, event);
  }
  button(data, changed) {
    if (data.echoLane!=null) return this.play('campEcho',Number(data.echoLane));
    if (data.skill || 'taunt' in data || data.move || hasOwnSound.has(data.action)) return;
    if (changed) this.play('uiForge');
    else if (back.has(data.action)) this.play('uiBack');
    else if (data.action || data.setting || data.difficulty) this.play('uiAccept');
    else this.play('uiMove');
  }
  selectRefugeTrack(id) {
    if (id==='song') { this.songCamp=true; return true; }
    if (id && !this.refugeTracks.some(t => t.id === id)) return false;
    this.songCamp=false;
    this.refugeTrack = id;
    this.recorded?.select(id);
    return true;
  }
  update(game, sceneKey = null, preview = null, arrangement = null) {
    if (!this.music) return;
    const hidden = this.muted || document.hidden;
    const musicOn = !hidden && this.musicEnabled && this.volume > 0;
    const fx = !hidden && this.enabled ? this.effectsVolume ** 2 * .48 : 0;
    if (this.fxTarget !== fx) {
      this.fxTarget = fx;
      this.master.gain.setTargetAtTime(fx, this.ctx.currentTime, .008);
      if (!fx) { this.effects.stop(); this.instruments.stop(); this.song.foley.stop(); }
    }
    if (this.musicOn !== musicOn) {
      this.musicOn = musicOn;
      this.musicGate.gain.setTargetAtTime(musicOn ? 1.32 : 0, this.ctx.currentTime, .009);
    }
    const stage = game.stage, world = stage.world.id;
    const playingBoss=game.phase==='boss' && (game.boss || game.champion);
    if (musicOn && game.boss && !game.zero) this.solos.load(world);
    if (fx && game.boss && !game.zero) this.instruments.load(world);
    const concert=musicOn && !preview && !game.zero ? liveSolo(game) : null;
    const scoring=!preview && !!arrangement;
    if (game.zero && game.phase!=='boss') this.instruments.stop();
    this.song.update(scoring && musicOn ? arrangement : null,this.volume);
    this.solos.sync(musicOn ? preview || concert : null, musicOn ? this.volume : 0,!!concert);
    if (fx && this.ready) this.effects.watch(game, world);
    const recorded = !scoring && sceneKey === 'refuge' && !!this.refugeTrack && !!this.recorded;
    this.recorded?.update(recorded && musicOn, this.volume);
    this.music.enabled = !scoring && musicOn && (!recorded || this.recorded.failed);
    const ended = game.phase === 'dead' || game.phase === 'intermission';
    const key = sceneKey || (game.phase === 'menu' || ended ? 'menu' : world);
    const boss = !!(game.boss || game.champion) && !ended;
    const act = game.boss?.phase ?? (game.champion && game.champion.hp<=game.champion.maxHp/2 ? 2 : 1);
    const energy = boss ? act : game.frenzy || game.surge || game.elapsed >= 104 ? 3 : game.elapsed >= 72 ? 2 : game.elapsed >= 24 ? 1 : 0;
    const mix = game.phase === 'transition' ? .18 : quietPhases.has(game.phase) ? .4 : 1;
    const playing = key !== 'refuge' && key !== 'menu';
    this.music.volume = this.volume * mix;
    this.music.setScene(key, boss, act >= 2, hidden, playing ? stage.local : 1, playing ? energy : 0);
    this.music.syncBattle(!scoring && playingBoss,concert && this.solos.voice ? concert : null);
    this.music.update();
  }
  inspect() {
    const music = this.music, recorded = music?.key === 'refuge' && this.refugeTrack && this.recorded;
    const theme = THEMES[music?.key || 'menu'];
    const synthetic = !recorded || recorded.failed;
    const solo = SOLOS[this.solos?.voice?.world];
    const song = this.song?.current;
    return {
      state: this.ctx?.state || 'awaiting-gesture', enabled: this.musicEnabled, muted: this.muted,
      volume: this.volume, effects: this.enabled, effectsVolume: this.effectsVolume,
      track: song ? 'A Última Canção' : solo?.name ?? (synthetic ? music?.battle ? theme.guardian : theme.name : recorded.name),
      playback: song ? this.ready ? 'playing' : 'paused' : solo ? 'playing' : synthetic ? music?.quiet || !this.ready ? 'paused' : 'playing' : recorded.state,
      boss: music?.boss || false, bpm: song ? song.mode==='zero' ? ZERO_BPM : song.mode==='film' ? 72 : 68 : solo?.bpm ?? (synthetic ? music?.bpm : null), intensity: music?.intensity ?? 0,
    };
  }
}
