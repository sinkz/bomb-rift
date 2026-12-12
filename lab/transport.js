import { asset } from './assets.js';
import { musicPath, contactTime } from './catalog.js';

// The recordings include a reverb tail beyond bar four. Let the ringing
// note decay over the next downbeat without offsetting the animation.
function loopBuffer(ctx,source,length){
  const rate=source.sampleRate,frames=Math.round(rate*length);
  if(frames>=source.length)return source;
  const clip=ctx.createBuffer(source.numberOfChannels,frames,rate);
  const fade=Math.min(source.length-frames,Math.round(rate*.18));
  for(let c=0;c<source.numberOfChannels;c++){
    const from=source.getChannelData(c),to=clip.getChannelData(c);
    to.set(from.subarray(0,frames));
    for(let j=0;j<fade;j++)to[j]+=from[frames+j]*(1-j/fade)**2;
  }
  return clip;
}

// Keep a single clock for seeking through the windup, hit and decay, even
// when the user loops an isolated impact at one quarter speed.
function trackFor(ctx,source,id,length){
  if(id==='Solo')return {clip:source,repeat:loopBuffer(ctx,source,length)};
  const rate=source.sampleRate,frames=Math.round(rate*length);
  const start=Math.round(rate*(id==='Strike'?contactTime:.11));
  const clip=ctx.createBuffer(source.numberOfChannels,frames,rate);
  const fade=Math.round(rate*.09);
  for(let c=0;c<source.numberOfChannels;c++){
    const data=clip.getChannelData(c);
    data.set(source.getChannelData(c).subarray(0,frames-start),start);
    for(let k=1;k<fade;k++)data[frames-k]*=k/fade;
  }
  return {clip,repeat:clip};
}

// The audio clock is authoritative while a track is audible. Both rigs and
// the playhead use the same fractional time, even at 0.25× or after a seek.
export class Transport {
  position=0;
  length=1;
  loop=true;
  speed=1;
  playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  sound=false;
  index=-1;
  track=null;
  pausedByTab=false;
  audio=null;
  source=null;
  buffers=new Map();
  stamp=performance.now()/1000;

  constructor(onError){
    this.onError=onError;
    document.addEventListener('visibilitychange',()=>{
      this.update();
      this.pausedByTab=document.hidden;
      this.sync();
    });
  }
  get active(){return this.playing&&!this.pausedByTab;}
  get audible(){return this.active&&this.sound&&!!this.track;}
  get u(){return this.position/this.length;}
  now(){return this.source?this.audio.currentTime:performance.now()/1000;}
  update(){
    const now=this.now();
    if(this.active){
      this.position+=Math.max(0,now-this.stamp)*this.speed;
      if(this.position>=this.length){
        if(this.loop)this.position%=this.length;
        else{this.position=this.length;this.playing=false;this.silence();}
      }
    }
    this.stamp=now;
  }
  silence(){
    if(!this.source)return;
    const now=this.audio.currentTime;
    this.level.gain.cancelScheduledValues(now);
    this.level.gain.setTargetAtTime(0,now,.005);
    this.source.stop(now+.028);
    this.source=null;
  }
  sync(){
    this.silence();
    this.stamp=this.now();
    if(!this.audible)return;
    const {track:path,id,audio:ctx,length}=this;
    if(!this.buffers.has(path)){
      this.buffers.set(path,null);
      fetch(asset(path)).then(r=>r.arrayBuffer())
        .then(bytes=>ctx.decodeAudioData(bytes))
        .then(buffer=>{
          this.buffers.set(path,trackFor(ctx,buffer,id,length));
          if(this.track===path&&this.audible){this.update();this.sync();}
        }).catch(()=>{
          this.buffers.delete(path);
          if(this.track===path){this.sound=false;this.onError();}
        });
    }
    const track=this.buffers.get(path);
    if(!track)return;
    const player=this.source=ctx.createBufferSource();
    const gain=this.level=ctx.createGain();
    player.buffer=this.loop?track.repeat:track.clip;
    player.connect(gain);gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0,ctx.currentTime);
    gain.gain.setTargetAtTime(.56,ctx.currentTime,.004);
    player.onended=()=>{player.disconnect();gain.disconnect();};
    player.playbackRate.value=this.speed;
    player.loop=this.loop;
    player.loopEnd=this.length;
    player.start(0,this.position);
    this.stamp=this.now();
  }
  setSound(value){
    this.update();
    if(value){
      this.audio??=new AudioContext();
      this.audio.resume().catch(()=>{this.sound=false;this.silence();this.onError();});
    }
    this.sound=value;
    this.sync();
  }
  load(index,id,length){
    this.index=index;this.id=id;this.track=musicPath(index,id);this.length=length;
    this.position=0;this.sync();
  }
  seek(seconds,play=this.playing){
    this.position=Math.min(this.length,Math.max(0,seconds));
    this.playing=play;
    this.sync();
  }
  edit(changes){
    this.update();
    Object.assign(this,changes);
    if(this.playing&&this.position===this.length)this.position=0;
    this.sync();
  }
}
