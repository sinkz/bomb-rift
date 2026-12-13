import { battleShift } from './music.js';
import { SOLOS } from './solo-score.js';

// A sample belongs to the effects slider, even with the score muted.
// Decode on entry. Never replay a missed hit later when a request finishes.
export class InstrumentAudio {
  constructor(ctx,out,fetchFile=url=>globalThis.fetch(url)) {
    this.ctx=ctx;
    this.out=out;
    this.fetchFile=fetchFile;
    this.loads=new Map();
    this.buffers=new Map();
  }
  load(world) {
    if (!Object.hasOwn(SOLOS,world)) return;
    if (!this.loads.has(world)) {
      const ready=(async()=>{
        try {
          const res=await this.fetchFile(new URL(`./assets/strikes/${world}.mp3`,import.meta.url));
          if (res.ok) this.buffers.set(world,await this.ctx.decodeAudioData(await res.arrayBuffer()));
        } catch { /* The synthesized impact is always available. */ }
      })();
      this.loads.set(world,ready);
    }
    return this.loads.get(world);
  }
  play({world,musicTime=0,semitones,gain=1.41}) {
    const buffer=this.buffers.get(world);
    if (!buffer || this.ctx.state!=='running') return false;
    this.stop();
    const source=this.ctx.createBufferSource(), mix=this.ctx.createGain();
    source.buffer=buffer;
    source.playbackRate.value=2**((semitones??battleShift(world,musicTime))/12);
    mix.gain.value=gain;
    source.connect(mix); mix.connect(this.out);
    this.voice={source,mix};
    source.onended=()=>{
      source.disconnect(); mix.disconnect();
      if (this.voice?.source===source) this.voice=null;
    };
    source.start();
    return true;
  }
  stop() {
    if (!this.voice) return;
    const {source,mix}=this.voice, t=this.ctx.currentTime;
    this.voice=null;
    mix.gain.setTargetAtTime(0,t,.01);
    source.stop(t+.052);
  }
}
