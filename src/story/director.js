import { archive, choiceView, epilogue } from './archive.js';
import { local as L } from './assets.js';
import { Film, glyph } from './cinema.js';
import { Reliquary } from './props.js';
import { prepareOrbit } from './instruments.js';
import { ENDINGS } from './script.js';
import './cinema.css';
import './archive.css';

// One owner for the story clock, keyboard, inert state and return path. Reading
// a chapter never invokes a campaign action or changes the player's choices.
export class SongDirector {
  constructor(memory,sound,hooks) {
    Object.assign(this,{memory,sound,hooks});
    const root=this.root=document.createElement('section');
    root.hidden=true;
    root.id='song-stage';
    root.setAttribute('translate','no');
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-labelledby','song-heading');
    document.body.append(root);
    root.addEventListener('click',e=>{
      e.stopPropagation();
      const button=e.target.closest('button[data-song]');
      if(!button || button.disabled) return;
      sound.init();
      this.act(button.dataset.song,button.dataset.value);
    });
    document.addEventListener('bomb-rift:language',()=>{
      if (!this.active) return;
      if (this.film) {
        const {id,index,hold,span}=this.film,done=this.onFilmEnd;
        this.film.cut();
        this.film.closed=true;
        this.play(id,done,span);
        if (index>0) this.film.jump(index);
        if (hold) this.film.pause(true);
      } else if (this.page==='book') this.book(this.selected,this.finals);
      else if (this.page==='end') this.ending(this.endingId);
      else if (this.page==='call') this.call();
      else this.choose(this.page,this.back);
    });
  }
  get active(){return !this.root.hidden;}
  get state(){return this.memory.state;}
  get soft(){return !!this.hooks.arena()?.reducedMotion;}
  get quality(){return !!this.hooks.arena()?.quality;}
  get models(){return this.objects ||= new Reliquary(this.hooks.arena());}
  get arrangement() {
    if(!this.active) return null;
    return {mode:this.film ? this.film.hold?'hold':'film' : 'box', seals:this.state.seals};
  }
  begin(done) {
    this.memory.sync();
    this.onClose=done;
    this.origin=document.activeElement;
    this.selected=null;
    this.finals=false;
    this.encore=false;
    this.show();
  }
  show() {
    if(this.active)return;
    this.hooks.releaseInput();
    this.sound.init();
    const app=document.getElementById('app');
    this.savedInert=app.inert;
    app.inert=true;
    this.root.hidden=false;
    document.body.classList.add('in-song');
  }
  hide() {
    this.root.hidden=true;
    this.root.replaceChildren();
    this.sound.song?.foley.stop();
    document.body.classList.remove('in-song');
    document.getElementById('app').inert=this.savedInert;
  }
  close() {
    this.hide();
    const onClose=this.onClose;
    this.onClose=null;
    onClose?.();
    if (this.origin?.isConnected && !this.origin.closest('[inert],[hidden]')) this.origin.focus({preventScroll:true});
    this.origin=null;
  }
  focus(selector='button:not(:disabled)') {
    const node=this.root.querySelector(selector)||this.root.querySelector('button:not(:disabled)');
    node?.focus({preventScroll:true});
    node?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  screen(page,html,focus) {
    this.show();
    this.page=this.root.dataset.page=page;
    delete this.root.dataset.chapter;
    this.root.innerHTML=html;
    this.focus(focus);
  }
  // Start global score timing only after the introduction. A skipped
  // introduction counts as seen but remains replayable in the archive.
  prologue(done) {
    this.memory.sync();
    if (this.state.opened || this.state.arcade) return done();
    this.begin(done);
    this.play('opening',()=>{this.memory.open();this.close();});
  }
  afterStage(id,done) {
    this.memory.sync();
    if (!id || this.state.arcade || this.state.seen.includes(id)) return done();
    this.begin(done);
    this.play(id,()=>{
      this.memory.seen(id);
      if (id==='abyss' && !this.state.voice) return this.choose('tune',()=>this.close());
      if (id==='frost' && this.memory.complete) return this.choose('gate',()=>this.close());
      this.close();
    });
  }
  openBook(done) {
    if (this.active) return;
    this.begin(done);
    this.book();
  }
  book(selected=this.selected,finals=this.finals,focus) {
    this.selected=selected;
    this.finals=finals;
    this.screen('book',archive(this.memory,selected,finals),focus || '.vinyl-rows [aria-pressed=true]');
    this.selected=this.root.querySelector('.vinyl-rows [aria-pressed=true]')?.dataset.value;
    this.back=()=>this.close();
  }
  play(id,done,span) {
    this.show();
    this.page='film';
    this.onFilmEnd=done;
    this.film=new Film({root:this.root,sound:this.sound,models:this.models,soft:this.soft,quality:this.quality},id,()=>{
      this.film=null;
      this.onFilmEnd=null;
      done();
    },span);
  }
  choose(page,back=()=>this.book()) {
    this.back=back;
    this.screen(page,choiceView(page,this.memory));
  }
  call() {
    this.taps=0;
    this.wait=0;
    this.answered=false;
    this.screen('call',`<div class="song-call">
      <small>${L('A vez do Faísca','Spark’s turn')}</small>
      <h2 id="song-heading">${L('Duas batidas pra chamar.','Two taps to call.')}</h2>
      <div class="call-model"></div>
      <button data-song="tap" class="song-gold">${glyph('music')} ${L('Tocar','Play')} <span aria-live="polite">0 / 2</span></button>
      <button data-song="back">${glyph('back')} ${L('Voltar','Back')}</button>
    </div>`);
    this.models.show(this.root.querySelector('.call-model'),'box',this.soft,this.quality);
    this.back=()=>this.choose('cadence');
  }
  tap() {
    if (this.taps>=2) return;
    this.taps++;
    if (this.sound.ready && this.sound.enabled && !this.sound.muted) {
      this.sound.song.foley.play('glass',this.sound.ctx.currentTime+.025,this.taps===1?440:587.33,.96,.31,{space:true});
    }
    this.root.querySelector('[data-song=tap] span').textContent=this.taps+' / 2';
    this.root.querySelector('.call-model').dataset.taps=this.taps;
    if (this.taps===2) {
      this.root.querySelector('h2').textContent=L('Agora, escute.','Now listen.');
      this.root.querySelector('[data-song=tap]').disabled=true;
      this.wait=2.85;
    }
  }
  ending(id) {
    this.endingId=id;
    this.screen('end',epilogue(this.memory,id));
    this.back=()=>this.close();
  }
  finish(id,span) {
    if(!this.memory.end(id)) return;
    this.play(id,()=>this.ending(id),span);
  }
  enter(encore=false) {
    if (!this.memory.complete || (encore && !this.memory.restored)) return;
    if(!this.memory.cross())return;
    prepareOrbit();
    this.encore=encore;
    const {streak,bomb,noDash}=this.state.retries[encore?'encore':'normal'];
    const rematch=bomb?'rematchBomb':streak%2===0?'rematchAgain':noDash?'rematchStill':'rematch';
    const intro=streak && !this.state.arcade ? rematch : encore?'encore':'crossing';
    this.play(intro,()=>{
      this.hide();
      this.hooks.launchZero(encore);
    });
  }
  // Leaving midway is neither a clear nor a death. All resumptions use
  // the same campaign object and the same pending scoreboard as on entry.
  returnFromZero(won) {
    this.show();
    if (won==null) return this.book('crossing',false);
    if (!won) return this.choose('lost');
    if (this.encore) return this.play('third',()=>this.ending('third'));
    this.play('cadence',()=>this.choose('cadence'));
  }
  act(op,value) {
    if (this.film) return this.film.action(op);
    if (op!=='tap') this.sound.play(op==='back'||op==='close'?'uiBack':'uiAccept');
    if(op==='back')return this.back?.();
    if(op==='close')return this.close();
    if(op==='select')return this.book(value,this.finals);
    if(op==='mode'){
      this.memory.setMode(!this.state.arcade);
      return this.book(this.selected,this.finals,'[data-song=mode]');
    }
    if(op==='aura') {
      this.memory.toggleGlow();
      return this.book(this.selected,this.finals,'[data-song=aura]');
    }
    if(op==='chapters'||op==='endings')return this.book(null,op==='endings',`[data-song="${op}"]`);
    if(op==='watch')return this.play(value,()=>{
      if (value==='opening') this.memory.open();
      else this.memory.seen(value);
      this.book();
    });
    if(op==='tune'){
      const {page,back}=this;
      return this.choose('tune',()=>page==='book'?this.book():this.choose(page,back));
    }
    if(op.startsWith('tune-')){
      this.memory.tune(op.slice(5));
      this.sound.play('skill');
      return this.back();
    }
    if(op==='cadence')return this.play('cadence',()=>this.choose('cadence'));
    if(['gate','encore'].includes(op))return this.choose(op);
    if(op==='cross'||op==='hard'||op==='retry')return this.enter(op==='hard'||(op==='retry'&&this.encore));
    // In the interactive ending the player supplies the third shot's two
    // notes. The archive plays the complete recorded version of that shot.
    if(op==='call')return this.play('duet',()=>this.call(),[0,2]);
    if(op==='tap')return this.tap();
    if(ENDINGS.includes(op))return this.finish(op);
  }
  frame(dt) {
    if (!this.active || document.hidden) return;
    if (this.film) this.film.frame(dt);
    else if(this.page==='call') {
      this.models.draw(2+this.models.time,Math.min(dt,.06),'knock');
      if (this.wait<=0) return;
      this.wait-=Math.min(dt,.15);
      if (!this.answered && this.wait<=2.09) {
        this.answered=true;
        this.root.querySelector('.call-model').dataset.taps='reply';
        this.root.querySelector('h2').textContent=L('Lume respondeu.','Lume answered.');
        if (this.sound.ready && this.sound.enabled && !this.sound.muted) this.sound.song.cue('reply');
      }
      if (this.wait<=0) this.finish('duet',[3]);
    }
  }
  key(e) {
    if (!this.active) return false;
    if(e.ctrlKey||e.metaKey||e.altKey) return true;
    const {code,target}=e;
    const button=target.closest('button');
    if(code==='Tab') {
      const list=[...this.root.querySelectorAll('button:not(:disabled)')];
      if(!list.length)return true;
      if(!button || e.shiftKey&&button===list[0] || !e.shiftKey&&button===list.at(-1)) {
        e.preventDefault();
        list[e.shiftKey?list.length-1:0].focus();
      }
      return true;
    }
    if (button && ['Space','Enter','NumpadEnter'].includes(code)) {
      if(e.repeat)e.preventDefault();
      return true;
    }
    e.preventDefault();
    if(e.repeat && !code.startsWith('Arrow'))return true;
    if(this.film) {
      const op=({Escape:'skip',Space:'next',Enter:'next',NumpadEnter:'next',ArrowRight:'next',ArrowLeft:'prev',KeyP:'pause'})[code];
      if (op && !e.repeat) this.film.action(op);
      return true;
    }
    if(code==='Escape')this.back?.();
    if(code.startsWith('Arrow')){
      const list=[...this.root.querySelectorAll('button:not(:disabled)')];
      const step=code==='ArrowLeft'||code==='ArrowUp'?-1:1;
      const next=list[(list.indexOf(button)+step+list.length)%list.length];
      next?.focus();
      this.sound.play('uiMove');
    }
    return true;
  }
}
