import { Effects } from '../../src/sound-effects.js';
import { SongScore } from '../../src/story/score.js';

// Keep the game's cue synthesizer, dialogue levels and limiter. There is no
// game session, soundtrack download or preferences store in this player.
export class Mix {
  enabled = true;
  effectsVolume = .8;
  silent = false;
  get ready() { return this.ctx?.state === 'running'; }

  init() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!this.ctx) {
      const ctx = this.ctx = new Audio();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -7;
      limiter.knee.value = 5;
      limiter.ratio.value = 14;
      limiter.attack.value = .003;
      limiter.release.value = .17;
      this.output = ctx.createGain();
      this.output.gain.value = this.silent ? 0 : .75;
      limiter.connect(this.output).connect(ctx.destination);
      this.master = ctx.createGain();
      this.master.gain.value = this.effectsVolume ** 2 * .48;
      this.master.connect(limiter);
      this.duck = ctx.createGain();
      this.duck.gain.value = 1.32;
      this.duck.connect(limiter);
      this.song = new SongScore(ctx, this.duck, this.master);
      this.effects = new Effects(ctx, this.master, () => {});
    }
    if (!this.ready && !document.hidden) this.ctx.resume().catch(() => {});
  }
  // Mute downstream of the voice clock so unmuting rejoins the same syllable.
  toggle() {
    this.silent = !this.silent;
    if (this.output) this.output.gain.setTargetAtTime(this.silent ? 0 : .75, this.ctx.currentTime, .008);
  }
  dialogue(active) {
    const gain = this.duck.gain, now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(active ? .33 : 1.32, now, active ? .019 : .17);
  }
  play(name, event) {
    if (!this.ctx || document.hidden) return;
    if (name === 'campEcho') this.song.echo(event);
    else this.effects.play(name, event);
  }
  update(arrangement) {
    this.song?.update(document.hidden ? null : arrangement, .42);
  }
  stop() {
    this.update(null);
    this.song?.foley.stop();
    this.effects?.stop();
  }
}
