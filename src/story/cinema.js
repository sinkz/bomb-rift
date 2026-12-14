import { CAST, CHAPTERS, ENDINGS, WORLDS } from './script.js';
import { lang, local as L, readVoice, still, voiceId } from './assets.js';
import { INSTRUMENTS } from './instruments.js';
import { FilmFX } from './film-fx.js';

const BACKS={box:'embers',bell:'ruins',guitar:'forge',harp:'abyss',drum:'garden',disc:'storm',organ:'frost'};
export const cueSource = cue => BACKS[cue.art] || cue.art;
export const actorName = role => lang()==='en' && role>=13 ? ['Spark','Spark Zero'][role-13] : CAST[role];
const trim=n=>String(n).padStart(2,'0');
export function labelFor(id) {
  if (id==='opening') return L('Prólogo','Prologue');
  if (id==='coffee') return L('Epílogo','Epilogue');
  if (id==='third') return L('Depois do bis','After the encore');
  if (ENDINGS.includes(id)) return L('Final','Ending')+' '+['I','II','III'][ENDINGS.indexOf(id)];
  if (WORLDS.includes(id)) return L('Memória ','Memory ')+trim(WORLDS.indexOf(id)+1);
  return L('Além da fenda','Beyond the rift');
}

const paths={
  play:'M7 3 21 12 7 21Z',next:'M3 4 15 12 3 20ZM17 4H21V20H17Z',
  pause:'M5 4H10V20H5ZM14 4H19V20H14Z', skip:'M1 4 12 12 1 20ZM12 4 23 12 12 20Z',
  back:'M14 4 5 12 14 20 17 17 11 12 17 7Z',close:'M5 2 12 9 19 2 22 5 15 12 22 19 19 22 12 15 5 22 2 19 9 12 2 5Z',
  lock:'M5 10V8A7 7 0 0 1 19 8V10H21V22H3V10ZM9 10H15V8A3 3 0 0 0 9 8Z',
  music:'M8 6 21 2V17A4 3.5 0 1 1 18 14V8L11 10V19A4 3.5 0 1 1 8 16Z',
  check:'M2 12 5 9 10 14 19 4 22 7 10 20Z', spark:'M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z',
  gear:'M10 1H14L15 4 18 5 21 4 23 8 21 11V14L23 16 21 20 17 19 15 20 14 23H10L9 20 6 19 3 20 1 16 3 14V10L1 8 3 4 6 5 9 4ZM12 8A4 4 0 1 0 12.01 8Z',
};
export function glyph(id) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${paths[id]}"/></svg>`;
}

export class Film {
  constructor({root,sound,models,soft,quality},id,done,span=[]) {
    Object.assign(this,{root,sound,models,soft,quality,id,done});
    this.span=span;
    this.chapter={...CHAPTERS[id],cues:CHAPTERS[id].cues.slice(...span)};
    this.locale=lang();
    this.buffers=new Map();
    this.images=new Map();
    const {title,cues}=this.chapter;
    this.hold=false;
    root.dataset.page='film';
    root.dataset.chapter=id;
    root.innerHTML=`<div class="reel" tabindex="-1">
      <div class="reel-art" aria-hidden="true"></div><div class="reel-ink"></div>
      <div class="reel-mechanism" aria-hidden="true"></div><canvas class="reel-fx" aria-hidden="true"></canvas>
      <div class="reel-bars" aria-hidden="true"></div>
      <header><div class="reel-heading"><small>${labelFor(id)}</small><h2 id="song-heading">${title[this.locale]}</h2></div>
        <button data-song="skip">${L('Pular cena','Skip scene')} ${glyph('skip')}</button></header>
      <div class="reel-caption" aria-live="polite" aria-atomic="true"><strong></strong><p></p></div>
      <footer><div class="reel-frames" aria-hidden="true">${cues.map(()=>'<i></i>').join('')}</div>
        <button data-song="prev" aria-label="${L('Fala anterior','Previous line')}">${glyph('back')}</button>
        <button data-song="pause" aria-label="${L('Pausar','Pause')}">${glyph('pause')}</button>
        <button data-song="next" aria-label="${L('Avançar','Next')}">${glyph('next')}</button>
      </footer></div>`;
    this.el=root.firstElementChild;
    this.host=root.querySelector('.reel-mechanism');
    this.art=root.querySelector('.reel-art');
    this.caption=root.querySelector('.reel-caption');
    this.pauseButton=root.querySelector('[data-song=pause]');
    this.marks=[...root.querySelectorAll('.reel-frames i')];
    this.fx=new FilmFX(root.querySelector('.reel-fx'),soft,quality);
    this.jump(0);
    this.el.focus({preventScroll:true});
  }
  load(cue) {
    if (!cue) return;
    const src=cueSource(cue);
    if (!this.images.has(src)) {
      const img=new Image();
      img.src=still(src);
      this.images.set(src,img);
    }
    if (cue.role==null || !this.sound.ctx || !this.sound.enabled || this.buffers.has(cue.id)) return;
    this.buffers.set(cue.id,null);
    readVoice(this.sound.ctx,voiceId(cue)).then(buf=>{
      if (!this.closed) this.buffers.set(cue.id,buf);
    }).catch(()=>{}); // A disconnected browser can always read and skip a line.
  }
  jump(i) {
    const cue=this.chapter.cues[i];
    if (this.closed || i<0) return;
    if (!cue) return this.finish();
    this.cut();
    this.index=i;
    this.cue=cue;
    this.time=0;
    this.spoken=false;
    this.offset=0;
    this.duration=cue.seconds;
    this.load(cue);
    this.load(this.chapter.cues[i+1]);
    const src=cueSource(cue),model=cue.art==='box'||INSTRUMENTS.includes(cue.art);
    this.model=model;
    this.el.dataset.model=model ? cue.art : '';
    this.el.dataset.fx=cue.fx;
    this.el.dataset.art=src;
    this.art.style.backgroundImage=`url("${this.images.get(src).src}")`;
    this.el.classList.remove('cut');
    void this.el.offsetWidth;
    this.el.classList.add('cut');
    this.host.hidden=!model;
    if (model) this.models.show(this.host,cue.art,this.soft,this.quality);
    this.el.querySelector('[data-song=prev]').disabled=i===0;
    this.marks.forEach((mark,k)=>mark.style.setProperty('--fill',k<i?'100%':'0%'));
    this.caption.hidden=cue.role==null;
    this.caption.firstElementChild.textContent=cue.role==null?'':actorName(cue.role);
    this.caption.lastElementChild.textContent=cue[this.locale] || '';
    this.el.style.setProperty('--speaker',cue.role===12?'#6bfbeb':cue.role===14?'#ef9fff':'#ffcf65');
    this.waiting=model && this.models.pending;
    if (!this.waiting && !this.hold && this.canSpeak()) this.sound.song.cue(cue.fx);
    this.paint(0);
  }
  canSpeak() {
    const a=this.sound;
    return a.ready && a.enabled && a.effectsVolume && !a.muted && !document.hidden;
  }
  speak(buffer) {
    const {ctx,master}=this.sound;
    const source=ctx.createBufferSource(),volume=ctx.createGain();
    source.buffer=buffer;
    volume.gain.value=1.89;
    source.connect(volume).connect(master);
    this.sound.dialogue(true);
    this.voice={source,volume,at:ctx.currentTime+.02};
    this.spoken=true;
    this.duration=Math.max(this.duration,this.time+buffer.duration-this.offset+.3);
    source.onended=()=>{
      source.disconnect();volume.disconnect();
      if (this.voice?.source===source) {
        this.voice=null;
        this.sound.dialogue(false);
      }
    };
    source.start(this.voice.at,this.offset);
  }
  cut() {
    this.sound.song?.foley.stop();
    if (!this.voice) return;
    const {ctx}=this.sound;
    const {source,volume,at}=this.voice;
    this.voice=null;
    this.offset+=Math.max(0,ctx.currentTime-at);
    this.spoken=this.offset>=source.buffer.duration;
    volume.gain.setTargetAtTime(0,ctx.currentTime,.006);
    source.stop(ctx.currentTime+.035);
    this.sound.dialogue(false);
  }
  pause(hold=!this.hold) {
    this.hold=hold;
    if (hold) this.cut();
    this.pauseButton.innerHTML=glyph(hold?'play':'pause');
    this.pauseButton.setAttribute('aria-label',hold?L('Continuar','Resume'):L('Pausar','Pause'));
    this.el.classList.toggle('on-hold',hold);
  }
  paint(dt) {
    if (this.model) this.models.draw(this.time,dt,this.cue.fx);
    this.fx.draw(this.time,this.cue,this.model);
    this.marks[this.index].style.setProperty('--fill',Math.min(100,this.time/this.duration*100).toFixed(2)+'%');
  }
  frame(dt) {
    if (document.hidden || this.closed) return;
    if (this.hold) { if (this.model) this.models.draw(this.time,0,this.cue.fx); return; }
    if (this.waiting) {
      if (this.models.pending) return;
      this.waiting=false;
      if (this.canSpeak()) this.sound.song.cue(this.cue.fx);
    }
    this.time+=Math.min(.2,dt);
    if (this.time>.23 && !this.spoken && this.canSpeak()) {
      const buffer=this.buffers.get(this.cue.id);
      if (buffer && (this.time<1.65 || this.offset>0)) this.speak(buffer);
    }
    this.paint(dt);
    if (this.time>=this.duration && (!this.voice || this.time>this.duration+1.5)) this.jump(this.index+1);
  }
  action(op) {
    if (op==='skip') this.finish();
    else if (op==='next') this.jump(this.index+1);
    else if (op==='prev') this.jump(this.index-1);
    else if (op==='pause') this.pause();
  }
  finish() {
    if (this.closed) return;
    this.cut();
    this.closed=true;
    this.buffers.clear();
    this.images.clear();
    this.done();
  }
}
