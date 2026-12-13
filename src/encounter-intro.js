import { challengerFor } from './champions.js';
import { sheet } from './pixel-atlas.js';
import { getLocale, setHTML, t } from './i18n.js';
import { lang, local as L, readVoice, voiceId } from './story/assets.js';

const rounds = { hunt:'Minichefe', chase:'Perseguição', duel:'Duelo final' };
const pad = n => String(n).padStart(2,'0');
const voiceFile = (stage,exit=false) => (getLocale()==='en' ? 'en-' : 'pt-') + (exit?'exit-':'') + pad(stage.index+1);
const speechBars = 84;

// Read the actual syllables, including their silences. No analyser, timer or
// animation loop needs to live after the portrait is dismissed.
export function envelope(buffer) {
  const data=buffer.getChannelData(0);
  const step=data.length/speechBars;
  return Array.from({length:speechBars},(_,i)=>{
    let sum=0;
    for (let j=Math.floor(step*i); j<Math.floor(step*(i+1)); j+=4) sum+=data[j]*data[j];
    return Math.min(1,Math.sqrt(4*sum/step)*3.75);
  });
}

export function isIntroduction(event, stage) {
  return event.type === 'champion' || event.type === 'bossEntrance' ||
    event.type === 'boss' && stage.kind === 'chase';
}

export function introMarkup(stage, memory=null) {
  const {name,title,line}=challengerFor(stage);
  const mark=stage.kind==='hunt'?' champion-art':'';
  const stamp=memory?.streak ? `<span translate="no">${L('Revanche','Rematch')} ×${memory.streak}</span>`
    : `<span>${stage.world.name}</span>`;
  const sparks=Array.from({length:19},(_,i)=>
    `<i style="--y:${5+(i*37)%90}%;--w:${4+i%6}%;--d:-${(i*7%23)/10}s;--t:${1+(i*19%9)*.13}s"></i>`).join('');
  return `<div class="vs-streaks" aria-hidden="true"><div></div></div>
    <div class="vs-sparks" aria-hidden="true">${sparks}</div>
    <div class="vs-stage">
      <div class="vs-orbit" aria-hidden="true"></div>
      <div class="vs-portrait">${sheet('guardian-art'+mark,stage.worldIndex)}</div>
      <div class="vs-type">
        <div class="vs-chapter"><strong>${rounds[stage.kind]}</strong> ${stamp}</div>
        <h2 id="rival-name">${name}</h2>
        <div class="vs-title">${title}</div>
        <p id="rival-line" translate="no">“${memory ? memory[lang()] : t(line)}”</p>
        <canvas class="vs-voice" aria-hidden="true" height="44" width="672"></canvas>
      </div>
    </div>
    <button type="button" class="vs-skip"><span>Pular</span><b aria-hidden="true">▸▸</b></button>`;
}

// The cut-in owns presentation time only. No hidden combat ticks, no expired
// bombs when you come back and no extra time credited to the run.
export class EncounterIntro {
  constructor(sound) {
    this.sound=sound;
    const root=this.root=document.createElement('section');
    root.id='encounter-intro';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-labelledby','rival-name');
    root.setAttribute('aria-describedby','rival-line');
    root.hidden=true;
    document.body.append(root);
    root.addEventListener('click',e=>{
      if (e.target.closest('button')) { e.stopPropagation(); this.close(); }
    });
  }
  get active() { return !this.root.hidden; }
  async loadVoice(file) {
    const response=await fetch(new URL(`./assets/voices/${file}.mp3`,import.meta.url));
    if (!response.ok) throw new Error(response.statusText);
    return this.sound.ctx.decodeAudioData(await response.arrayBuffer());
  }
  prepare(stage,memory=null) {
    const {sound}=this, file=memory ? voiceId(memory) : voiceFile(stage);
    if (!sound.ctx) return;
    if (this.loading===file) return this.ready;
    this.loading=file;
    this.stageFile=voiceFile(stage);
    this.buffer=null;
    this.bars=null;
    this.farewell=null;
    if (stage.kind==='chase') this.loadVoice(voiceFile(stage,true)).then(buffer=>{
      if (this.loading===file) this.farewell=buffer;
    }).catch(()=>{ /* The signed caption still plays if the asset is unavailable. */ });
    const speech=memory ? readVoice(sound.ctx,file) : this.loadVoice(file);
    this.ready=speech.then(buffer=>{
      if (this.loading===file) {
        this.buffer=buffer;
        this.bars=envelope(buffer);
      }
    }).catch(()=>{
      // A lost connection must never block the fight. Captions always play.
      if (this.loading===file) this.loading=null;
    });
    return this.ready;
  }
  flee(stage) {
    const {sound,farewell}=this;
    if (!farewell || this.stageFile!==voiceFile(stage) || !sound.ready || !sound.enabled ||
        !sound.effectsVolume || sound.muted || document.hidden) return;
    this.stopFarewell();
    const ctx=sound.ctx, source=ctx.createBufferSource(), volume=ctx.createGain();
    this.leaving={source,volume};
    source.buffer=farewell;
    volume.gain.value=1.91;
    source.connect(volume).connect(sound.master);
    sound.dialogue(true);
    source.onended=()=>{
      source.disconnect();volume.disconnect();
      if (this.leaving?.source!==source) return;
      sound.dialogue(false);
      this.leaving=null;
    };
    source.start(ctx.currentTime+.11);
  }
  stopFarewell() {
    if (!this.leaving) return;
    const t=this.sound.ctx.currentTime;
    this.leaving.volume.gain.setTargetAtTime(0,t,.008);
    this.leaving.source.stop(t+.05);
    this.leaving=null;
    this.sound.dialogue(false);
  }
  show(stage, preview=false, under=null, memory=null) {
    this.close();
    const {root,sound}=this;
    this.preview=preview;
    this.focus=document.activeElement;
    this.under=under || document.querySelector(preview?'#atlas':'#app > main');
    if (this.under) { this.inert=this.under.inert; this.under.inert=true; }
    this.time=0;
    this.end=3.6;
    this.color=stage.world.color;
    this.prepare(stage,memory);
    root.style.setProperty('--world-color',stage.world.color);
    root.dataset.world=stage.world.id;
    root.dataset.kind=stage.kind;
    setHTML(root,introMarkup(stage,memory));
    root.hidden=false;
    this.wave=root.querySelector('canvas').getContext('2d');
    root.querySelector('button').focus({preventScroll:true});
    sound.play('rival',{world:stage.world.id});
  }
  drawVoice(at) {
    if (!this.wave || !this.bars) return;
    const ctx=this.wave;
    const playhead=at*speechBars;
    ctx.clearRect(0,0,672,44);
    for (let i=0; i<this.bars.length; ++i) {
      const peak=Math.max(0,1-Math.abs(i-playhead)/4);
      const h=Math.max(1.5,this.bars[i]*(14+peak*7));
      ctx.fillStyle=peak>.6 ? '#fff9dd' : this.color;
      ctx.globalAlpha=i<playhead || peak>.1 ? .96 : .34;
      ctx.fillRect(8*i,22-h,5,h*2);
    }
  }
  frame(dt) {
    if (!this.active) return;
    // A cold GPU upload can occupy the whole first second. Start the
    // introduction on its own first painted frame, never before it.
    this.time+=Math.min(dt,.15);
    const {sound,buffer}=this;
    if (sound.ready && sound.enabled && sound.effectsVolume && !sound.muted && !document.hidden) {
      if (!this.source && buffer && this.time>=.39) {
        const ctx=sound.ctx;
        this.source=ctx.createBufferSource();
        this.source.buffer=buffer;
        this.volume=ctx.createGain();
        this.volume.gain.value=1.91;
        this.source.connect(this.volume).connect(sound.master);
        sound.dialogue(true);
        this.voiceStart=ctx.currentTime+.036;
        this.source.start(this.voiceStart);
        this.end=Math.max(3.42,this.time+buffer.duration+.24);
      }
      if (this.source) {
        const played=Math.max(0,sound.ctx.currentTime-this.voiceStart);
        this.drawVoice(played/this.source.buffer.duration);
        // Do not cut off a line if the Web Audio clock started a little late.
        if (played<this.source.buffer.duration && this.time<8) this.end=Math.max(this.end,this.time+.22);
      }
    }
    if (this.time>=this.end) this.close();
  }
  key(event) {
    if (!this.active) return false;
    const {code}=event;
    if (!event.ctrlKey && !event.metaKey && !event.altKey) event.preventDefault();
    if (!event.repeat && ['Enter','NumpadEnter','Space','Escape','KeyP'].includes(code)) this.close();
    return true;
  }
  close() {
    this.stopFarewell();
    if (!this.active) return;
    if (this.source) {
      const now=this.sound.ctx.currentTime;
      this.sound.dialogue(false);
      const {source,volume}=this;
      source.onended=()=>{source.disconnect();volume.disconnect();};
      this.volume.gain.setTargetAtTime(0,now,.007);
      this.source.stop(now+.04);
      this.source=this.volume=null;
    }
    this.wave=null;
    this.root.hidden=true;
    this.root.replaceChildren();
    if (this.under) this.under.inert=this.inert;
    if (this.preview) this.focus?.focus({preventScroll:true});
    this.under=this.focus=null;
  }
}
