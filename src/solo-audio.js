import { barTime, SOLOS, soloTime } from './solo-score.js';

export function liveSolo(game) {
  if (game.phase !== 'boss') return null;
  const w = game.warnings.find(mark => mark.solo && mark.bossId === game.boss?.id);
  return w ? {world:w.solo.world, id:w.solo.id, time:soloTime(w)} : null;
}

// The simulation is the conductor. Decoding finishes asynchronously but can
// never start playback by itself, resurrecting the previous boss after a skip.
export class SoloAudio {
  constructor(ctx,destination,bed,fetchFile=url=>globalThis.fetch(url)) {
    this.ctx=ctx;
    this.destination=destination;
    this.bed=bed;
    this.fetchFile=fetchFile;
    this.cache=new Map();
    this.loads=new Map();
    this.voice=null;
  }
  load(world) {
    if (!Object.hasOwn(SOLOS,world)) return;
    if (this.loads.has(world)) return this.loads.get(world);
    const pending=(async()=>{
      try {
        const url=new URL(`./assets/solos/${world}.mp3`,import.meta.url);
        const res=await this.fetchFile(url);
        if (!res.ok) return;
        const buffer=await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.cache.set(world,buffer);
      } catch { /* Keep the regular score, visual beat and combat cues. */ }
    })();
    this.loads.set(world,pending);
    return pending;
  }
  stop(fade=.037) {
    const v=this.voice;
    if (!v) return;
    this.voice=null;
    const now=this.ctx.currentTime;
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(0,now,fade/4);
    v.source.stop(now+fade+.012);
    this.bed.gain.setTargetAtTime(1,now,.115);
  }
  sync(state,volume,accompany=false) {
    const now=this.ctx.currentTime, v=this.voice;
    if (!state || !volume || this.ctx.state!=='running') {
      const coda=v && !state && volume && now-v.start>barTime(v.world)*4-.065;
      this.stop(coda?.67:.049);
      return;
    }
    const {id,world}=state;
    const time=Math.max(0,state.time);
    if (v) {
      // Re-seek after a stall, a retry or a sizeable hit stop. Normal frame
      // jitter is small enough to leave the playing source uninterrupted.
      if (v.world!==world || v.id!==id || Math.abs(now-v.start-time)>.105) this.stop(.024);
      else {
        if (v.volume!==volume) {
          v.gain.gain.setTargetAtTime(volume*.78,now,.024);
          v.volume=volume;
        }
        return;
      }
    }
    const buffer=this.cache.get(world);
    if (!buffer) { this.load(world); return; }
    if (time>=buffer.duration) return;
    const source=this.ctx.createBufferSource(),gain=this.ctx.createGain();
    source.buffer=buffer;
    source.connect(gain);
    gain.connect(this.destination);
    gain.gain.value=0;
    gain.gain.setTargetAtTime(volume*.78,now,time<.06?.002:.009);
    this.bed.gain.setTargetAtTime(accompany ? .96 : .035,now,.026);
    this.voice={id,world,source,gain,start:now-time,volume};
    source.onended=()=>{
      source.disconnect();
      gain.disconnect();
      if (this.voice?.source===source) {
        this.voice=null;
        this.bed.gain.setTargetAtTime(1,this.ctx.currentTime,.115);
      }
    };
    source.start(now,time);
  }
}
