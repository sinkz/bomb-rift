import { challengerFor } from './champions.js';
import { sheet } from './pixel-atlas.js';
import { getLocale, setHTML, t } from './i18n.js';

const rounds = { hunt:'Minichefe', chase:'Perseguição', duel:'Duelo final' };
const pad = n => String(n).padStart(2,'0');
const voiceFile = stage => (getLocale()==='en' ? 'en-' : 'pt-') + pad(stage.index+1);

export function isIntroduction(event, stage) {
  return event.type === 'champion' || event.type === 'bossEntrance' ||
    event.type === 'boss' && stage.kind === 'chase';
}

export function introMarkup(stage) {
  const {name,title,line}=challengerFor(stage);
  const mark=stage.kind==='hunt'?' champion-art':'';
  const sparks=Array.from({length:19},(_,i)=>
    `<i style="--y:${5+(i*37)%90}%;--w:${4+i%6}%;--d:-${(i*7%23)/10}s;--t:${1+(i*19%9)*.13}s"></i>`).join('');
  return `<div class="vs-streaks" aria-hidden="true"><div></div></div>
    <div class="vs-sparks" aria-hidden="true">${sparks}</div>
    <div class="vs-stage">
      <div class="vs-orbit" aria-hidden="true"></div>
      <div class="vs-portrait">${sheet('guardian-art'+mark,stage.worldIndex)}</div>
      <div class="vs-type">
        <div class="vs-chapter"><strong>${rounds[stage.kind]}</strong> <span>${stage.world.name}</span></div>
        <h2 id="rival-name">${name}</h2>
        <div class="vs-title">${title}</div>
        <p id="rival-line">“${t(line)}”</p>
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
  prepare(stage) {
    const {sound}=this, file=voiceFile(stage);
    if (!sound.ctx || !sound.enabled || !sound.effectsVolume || sound.muted) return;
    if (this.loading===file) return;
    this.loading=file;
    this.buffer=null;
    const url=new URL(`./assets/voices/${file}.mp3`,import.meta.url);
    this.ready=fetch(url).then(response=>{
      if (!response.ok) throw new Error(response.statusText);
      return response.arrayBuffer();
    }).then(bytes=>sound.ctx.decodeAudioData(bytes)).then(buffer=>{
      if (this.loading===file) this.buffer=buffer;
    }).catch(()=>{
      // A lost connection must never block the fight. Captions always play.
      if (this.loading===file) this.loading=null;
    });
  }
  show(stage, preview=false, under=null) {
    this.close();
    const {root,sound}=this;
    this.preview=preview;
    this.focus=document.activeElement;
    this.under=under || document.querySelector(preview?'#atlas':'#app > main');
    if (this.under) { this.inert=this.under.inert; this.under.inert=true; }
    this.time=0;
    this.end=3.54;
    this.nextDip=0;
    this.prepare(stage);
    root.style.setProperty('--world-color',stage.world.color);
    root.dataset.world=stage.world.id;
    root.dataset.kind=stage.kind;
    setHTML(root,introMarkup(stage));
    root.hidden=false;
    root.querySelector('button').focus({preventScroll:true});
    sound.play('rival',{world:stage.world.id});
  }
  frame(dt) {
    if (!this.active) return;
    this.time+=dt;
    const {sound,buffer}=this;
    if (sound.ready && sound.enabled && sound.effectsVolume && !sound.muted && !document.hidden) {
      if (!this.source && buffer && this.time>=.36 && this.time<1.12) {
        const ctx=sound.ctx;
        this.source=ctx.createBufferSource();
        this.source.buffer=buffer;
        this.volume=ctx.createGain();
        this.volume.gain.value=1.58;
        this.source.connect(this.volume).connect(sound.master);
        this.source.start();
        this.end=Math.max(3.22,this.time+buffer.duration+.055);
      }
      if (this.source && this.time>=this.nextDip) {
        sound.dipMusic(.32,.31);
        this.nextDip=this.time+.2;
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
    if (!this.active) return;
    if (this.source) {
      const now=this.sound.ctx.currentTime;
      this.volume.gain.setTargetAtTime(0,now,.007);
      this.source.stop(now+.04);
      this.source=this.volume=null;
    }
    this.root.hidden=true;
    this.root.replaceChildren();
    if (this.under) this.under.inert=this.inert;
    if (this.preview) this.focus?.focus({preventScroll:true});
    this.under=this.focus=null;
  }
}
