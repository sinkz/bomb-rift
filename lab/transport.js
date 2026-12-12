import { asset } from './assets.js';
import { musicPath } from './catalog.js';

// The audio clock is authoritative while a solo is audible. Both rigs and
// the playhead use the same fractional time, even at 0.25× or after a seek.
export class Transport {
  position=0;
  length=1;
  loop=true;
  speed=1;
  playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  sound=false;
  index=-1;
  solo=false;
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
  get audible(){return this.active&&this.sound&&this.solo;}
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
    this.source?.stop();
    this.source?.disconnect();
    this.source=null;
  }
  sync(){
    this.silence();
    this.stamp=this.now();
    if(!this.audible)return;
    const i=this.index,ctx=this.audio;
    if(!this.buffers.has(i)){
      this.buffers.set(i,null);
      fetch(asset(musicPath(i))).then(r=>r.arrayBuffer())
        .then(bytes=>ctx.decodeAudioData(bytes))
        .then(buffer=>{
          this.buffers.set(i,buffer);
          if(this.index===i&&this.audible){this.update();this.sync();}
        }).catch(()=>{
          this.buffers.delete(i);
          if(this.index===i){this.sound=false;this.onError();}
        });
    }
    const buffer=this.buffers.get(i);
    if(!buffer)return;
    const player=this.source=ctx.createBufferSource();
    player.buffer=buffer;
    player.connect(this.gain);
    player.playbackRate.value=this.speed;
    player.loop=this.loop;
    player.loopEnd=this.length;
    player.start(0,this.position);
    this.stamp=this.now();
  }
  setSound(value){
    this.update();
    if(value){
      if(!this.audio){
        this.audio=new AudioContext();
        this.gain=this.audio.createGain();this.gain.gain.value=.56;
        this.gain.connect(this.audio.destination);
      }
      this.audio.resume().catch(()=>{this.sound=false;this.silence();this.onError();});
    }
    this.sound=value;
    this.sync();
  }
  load(index,solo,length){
    this.index=index;this.solo=solo;this.length=length;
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
