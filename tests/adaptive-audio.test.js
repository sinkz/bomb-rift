import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, seededRandom } from '../src/game.js';
import { WORLDS } from '../src/campaign.js';
import { PERFECT_WINDOW } from '../src/frenzy.js';
import { Sound } from '../src/audio.js';
import { Music, THEMES } from '../src/music.js';
import { Effects } from '../src/sound-effects.js';
import { Voices } from '../src/sound-kit.js';

// A deterministic Web Audio clock. Record scheduling requests, not browser PCM.
function clock() {
  const sources = [];
  const param = () => ({
    value: 1, cancelScheduledValues() {},
    setValueAtTime(v) { assert(Number.isFinite(v)); this.value = v; },
    setTargetAtTime(v) { this.setValueAtTime(v); },
    linearRampToValueAtTime(v) { assert(Number.isFinite(v)); },
    exponentialRampToValueAtTime(v) { assert(v > 0 && Number.isFinite(v)); },
  });
  const node = () => ({ connect() {}, disconnect() { this.detached = true; } });
  return {
    state: 'running', currentTime: 0, sources, sampleRate: 24000,
    createGain: () => ({ ...node(), gain: param() }),
    createDelay: () => ({ ...node(), delayTime: param() }),
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createBiquadFilter: () => ({ ...node(), Q: param(), frequency: param() }),
    createDynamicsCompressor: () => ({ ...node(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createConvolver: node,
    createBuffer(channels, length) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { getChannelData: c => data[c] };
    },
    createBufferSource() {
      const source = {
        ...node(), playbackRate: param(),
        start(t) { this.when = t; },
        stop(t) { this.until = t; },
      };
      sources.push(source); return source;
    },
    createOscillator() { return Object.assign(this.createBufferSource(), { frequency: param() }); },
  };
}

test('six world themes and guardian replies have complete phrases and playable notes', () => {
  const unique = new Set();
  for (const { id } of WORLDS) {
    const theme = THEMES[id], music = new Music(clock(), {});
    music.key = id;
    for (const [roots, melody] of [theme.verse, theme.answer, theme.fight]) {
      assert.equal(roots.length, 4); assert.equal(melody.length, 4);
      for (const line of melody) assert.match(line, /^[0-9.-]{8}$/);
      unique.add(melody.join(''));
    }
    const notes = [];
    music.voices.play = (voice, at, frequency, duration, amount) => {
      assert(frequency > 0 && frequency < 12000 && duration > 0 && amount > 0 && at >= 0);
      notes.push(voice);
    };
    for (const battle of [false, true]) for (const intensity of [0, 1, 2, 3]) {
      Object.assign(music, { battle, intensity });
      for (let i = 0; i < 128; i++) music.schedule(i, i * .25, .25);
    }
    assert(notes.includes(theme.lead) && notes.includes(theme.call));
  }
  assert.equal(unique.size, 18);
});

test('battle entry and orchestration changes align to bars, later acts keep their place', () => {
  const ctx = clock(), music = new Music(ctx, {});
  const played = [];
  music.schedule = step => played.push(step);
  const tick = () => { ctx.currentTime = Math.max(0, music.next - .04); music.update(); };
  music.setScene('ruins', false, false, false, 3, 0);
  tick(); tick();
  const tempo = music.bpm;
  music.setScene('ruins', false, false, false, 3, 3);
  for (let i = 0; i < 6; i++) tick();
  assert.equal(music.intensity, 0);
  tick(); assert.equal(music.intensity, 3);
  music.setScene('ruins', true, false, false, 3, 1);
  for (let i = 0; i < 7; i++) tick();
  assert.equal(music.battle, false);
  tick(); assert(music.battle); assert(music.bpm > tempo);
  music.setScene('ruins', true, true, false, 3, 2);
  for (let i = 0; i < 8; i++) tick();
  assert.equal(music.intensity, 2); assert.equal(played.at(-1), 8);
  music.setScene('ruins', true, true, false, 3, 3);
  for (let i = 0; i < 8; i++) tick();
  assert.equal(music.intensity, 3); assert.equal(played.at(-1), 16);
  ctx.currentTime += 15; music.update();
  assert.equal(played.at(-1), 17, 'a stalled frame cannot replay fifteen seconds of queued notes');
});

test('a perfect dash cue follows live nearby damage, never harmless, cancelled or paused marks', () => {
  const game = new Game({ random: seededRandom(39) }); game.start(1);
  const fx = new Effects(clock(), {}, () => {}), heard = [];
  fx.play = name => heard.push(name);
  const watch = () => fx.watch(game, 'ruins');
  const live = { cells: [{ x: 1, z: 1 }], timer: PERFECT_WINDOW + .01, damage: 12 };
  game.warnings.push(live);
  watch();
  live.timer = PERFECT_WINDOW;
  game.pause(); watch();
  game.pause(); game.player.dashCooldown = .2; watch();
  game.player.dashCooldown = 0;
  game.warnings = [{ ...live, perfect: true }, { ...live, effect: 'snare' }, { ...live, damage: 0 }, { ...live, cells: [{x: 5, z: 5}] }];
  watch();
  assert.deepEqual(heard, []);
  game.warnings.push(live);
  const before = JSON.stringify(game);
  watch(); watch(); watch();
  assert.deepEqual(heard, ['dashWindow']);
  assert.equal(JSON.stringify(game), before);
  game.warnings = [];
  game.plantBomb(); game.bombs[0].fuse = .5;
  watch(); watch();
  assert.deepEqual(heard, ['dashWindow','fuse']);
});

test('voices reuse their noise sample, cap simultaneous sounds, and disconnect on release', () => {
  const ctx = clock(), pool = new Voices(ctx, {}, 3);
  for (let i = 0; i < 80; i++) pool.play('noise', 0, 1400, .35, .35);
  assert.equal(ctx.sources.length, 3);
  assert.equal(ctx.sources[0].buffer, ctx.sources[1].buffer);
  for (const source of ctx.sources) {
    assert(source.until < .4);
    source.onended(); assert(source.detached);
  }
  assert.equal(pool.active.size, 0);
  pool.play('wood', 0, 410, .4, .25);
  pool.play('wood', .2, 510, .4, .25);
  ctx.currentTime = .19;
  pool.stop();
  assert(ctx.sources.at(-2).until > ctx.currentTime, 'sounding notes get a short release');
  assert.equal(ctx.sources.at(-1).until, ctx.currentTime, 'future notes must not start in the next scene');
});

test('saved sound settings stay independent and repeated gestures only fetch a master once', async t => {
  const ctx = clock(), store = new Map([['bomb-rift-audio-v1', '{"music":true,"effects":true,"volume":0.37}']]);
  const replace = (name, value) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]);
  };
  replace('window', { AudioContext: class { constructor() { return ctx; } } });
  replace('document', { hidden: false });
  replace('localStorage', { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) });
  const tracks = [{ id: 'violet', name: 'Violet', url: 'violet.mp3' }];
  const game = new Game({ random: seededRandom(12) });
  const sound = new Sound({ refugeTracks: tracks });
  assert.equal(sound.effectsVolume, .8);
  sound.effectsVolume = .46; sound.save();
  assert.equal(new Sound().effectsVolume, .46);
  assert.equal(new Sound().volume, .37);
  let requests = 0;
  ctx.decodeAudioData = async () => ({ numberOfChannels: 0, length: 1200, sampleRate: 10, duration: 120 });
  sound.prepare();
  sound.recorded.fetchFile = async () => { requests++; return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; };
  sound.prefetch(); await sound.recorded.loads.get('violet');
  for (let i = 0; i < 12; i++) { sound.init(); sound.update(game, 'refuge'); }
  assert.equal(requests, 1);
  assert.equal(sound.inspect().playback, 'playing');
  sound.musicEnabled = false; sound.update(game, 'refuge'); sound.button({ action: 'atlas' });
  assert.equal(sound.recorded.voice, null);
  assert(sound.effects.voices.active.size > 0);
  game.start(1);
  sound.musicEnabled = true; sound.enabled = false; sound.update(game);
  assert.equal(sound.effects.voices.active.size, 0); assert(sound.music.voices.active.size > 0);
  sound.enabled = true; sound.update(game);
  sound.play('pickup', { entityType: 'relic' }); ctx.currentTime += .18;
  sound.play('pickup', { entityType: 'crystal' }); sound.play('bossSignature');
  assert(sound.effects.voices.active.size > 0);
  sound.muted = true; sound.update(game);
  assert.equal(sound.master.gain.value, 0); assert.equal(sound.musicGate.gain.value, 0);
  assert.equal(sound.effects.voices.active.size + sound.music.voices.active.size, 0);
  sound.muted = false; document.hidden = true; sound.update(game);
  assert.equal(sound.master.gain.value, 0); assert.equal(sound.musicGate.gain.value, 0);
  assert.equal(sound.volume, .37);
});
