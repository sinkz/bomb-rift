import { SongDirector } from '../../src/story/director.js';
import { EncounterIntro, envelope } from '../../src/encounter-intro.js';
import { lang, local as L, readVoice, voiceId } from '../../src/story/assets.js';
import { WORLDS } from '../../src/story/script.js';
import { chapter, afterFilm, pad, story } from './program.js';
import { icon, control } from './icons.js';

// Retreat lines normally play on the battlefield. Here they use the same
// portrait and waveform as entrances and are identified as audio excerpts.
class Portrait extends EncounterIntro {
  prepare() {
    const { ctx } = this.sound;
    const clip = this.clip;
    this.buffer = this.bars = null;
    if (!ctx) return;
    const recording = clip.memory ? readVoice(ctx, voiceId(clip.memory))
      : this.loadVoice(lang() + '-' + clip.id);
    recording.then(buffer => {
      if (this.clip !== clip || !this.active) return;
      this.buffer = buffer;
      this.bars = envelope(buffer);
    }).catch(() => {}); // The signed caption also works without Web Audio.
  }

  present(clip) {
    this.clip = clip;
    const words = clip.exit ? {pt:clip.line, en:clip.line} : clip.memory;
    this.show(clip.stage, false, document.getElementById('app'), words);
    this.root.dataset.clip = clip.id;
    this.root.querySelector('.vs-skip').remove();
    this.root.querySelector('.vs-chapter strong').textContent = clip.label;
    this.root.tabIndex = -1;
    this.root.focus({preventScroll:true});
  }
}

const actionPages = {tune:'tune', gate:'gate', decision:'cadence', bonus:'encore'};
const arena = {quality:true, get reducedMotion() { return document.body.classList.contains('reduced-motion'); }};
const closeLabel = () => L('Voltar ao catálogo','Return to the catalog');
export function tools(sound) {
  const full = !!document.fullscreenElement;
  return control('mute',sound.silent?'VolumeX':'Volume2',sound.silent?L('Ativar som','Unmute'):L('Silenciar','Mute')) +
    (document.fullscreenEnabled ? control('full',full?'Minimize':'Maximize',full?L('Sair da tela cheia','Exit full screen'):L('Tela cheia','Full screen')) : '');
}

// Drive the real game director with a short-lived memory. Only the projection
// order lives here. Film, character voices, cues, props and the two-tap reply
// come from the game. No victory, unlock or save callback is ever called.
export class Projector extends SongDirector {
  constructor(sound, onReturn) {
    super({sync(){},state:{endings:[],encoreWins:0,defeats:0,seals:[]}}, sound,
      {arena:()=>arena, releaseInput(){}});
    this.portrait = new Portrait(sound);
    this.onReturn = onReturn;
  }
  get running() { return this.active || this.portrait.active; }

  start(mode, items, index=0) {
    this.mode = mode;
    this.items = items;
    this.startIndex = index;
    this.state.voice = null;
    this.begin(() => this.onReturn(this));
    this.roll(index);
  }
  get isCast() { return this.mode === 'cast'; }
  get path() { return this.mode === 'path'; }

  roll(index) {
    this.index = index;
    this.held = false;
    this.finished = false;
    const item = this.items[index];
    if (this.isCast) {
      this.root.hidden = true;
      this.portrait.present(item);
      this.page = 'portrait';
      this.state.seals = WORLDS.slice(0, item.stage.worldIndex+1);
      this.decorate(this.portrait.root);
    } else if (this.path && actionPages[item]) {
      this.choose(actionPages[item]);
    } else this.play(item, () => this.advance(item));
  }
  advance(id) {
    if (this.path) {
      const next = afterFilm(id);
      if (!next) return this.exit(true);
      if (actionPages[next]) this.choose(actionPages[next]);
      else this.play(next, () => this.advance(next));
    } else if (this.index+1 < this.items.length) this.roll(this.index+1);
    else this.exit(true);
  }
  play(id, done, span) {
    this.last = id;
    this.state.seals = WORLDS.slice(0, Math.min(6, story.indexOf(id)));
    super.play(id, done, span);
    const {film} = this;
    for (const cue of film.chapter.cues) film.load(cue);
    const progress = !this.path && this.items.length>1 ? pad(this.index+1)+' / '+this.items.length+'   ·   ' : '';
    film.el.querySelector('small').textContent = progress + chapter(id);
    const skip = film.el.querySelector('[data-song="skip"]');
    const label = this.path || this.index < this.items.length - 1 ? L('Próxima cena','Next scene') : L('Concluir','Finish');
    skip.title = label;
    skip.setAttribute('aria-label', label);
    skip.innerHTML = icon('SkipForward');
    const footer = film.el.querySelector('footer');
    footer.append(skip);
    if (!this.path && this.items.length>1) {
      footer.querySelector('[data-song="prev"]').insertAdjacentHTML('beforebegin',
        control('previous','SkipBack',L('Cena anterior','Previous scene'),!this.index?'disabled':''));
    }
    const next = film.el.querySelector('[data-song="next"]');
    next.innerHTML = icon('ChevronRight');
    next.setAttribute('aria-label',L('Próxima fala','Next line'));
    film.el.querySelector('[data-song="prev"]').innerHTML = icon('ChevronLeft');
    for (const b of footer.querySelectorAll('button')) b.title = b.getAttribute('aria-label');
    film.marks.forEach((m,i) => m.addEventListener('click', () => film.jump(i)));
    this.decorate(film.el);
  }
  decorate(root) {
    const toolbar = `<div class="screen-tools" translate="no">
      <div class="media-tools">${tools(this.sound)}</div>${control('exit','X',closeLabel())}</div>`;
    root.insertAdjacentHTML('beforeend', toolbar);
    if (!this.isCast) return;
    root.insertAdjacentHTML('beforeend',`
      <div class="vs-position" translate="no">${this.items.length>1 ? pad(this.index+1)+' / '+pad(this.items.length)+'   ·   ' : ''}${L('Fase','Stage')} ${pad(this.items[this.index].stage.number)}</div>
      <div class="portrait-controls" translate="no">
        ${control('previous','SkipBack',L('Anterior','Previous'),!this.index?'disabled':'')}
        ${control('restart','RotateCcw',L('Ouvir de novo','Replay'))}
        ${control('pause','Pause',L('Pausar','Pause'))}
        ${control('next','SkipForward',this.index+1<this.items.length?L('Próximo','Next'):L('Concluir','Finish'))}
      </div>`);
  }
  choose(page, back=()=>this.exit()) {
    super.choose(page, back);
    const note = this.root.querySelector('.coda footer span');
    note.textContent = L('Versão de cinema, sem combates. As escolhas valem só nesta sessão.',
      'Cinema edition without combat. Choices last for this screening only.');
    if (page === 'gate') {
      this.root.querySelector('[data-song="cycle"] .coda-copy > span').textContent =
        L('Volte à fogueira para recomeçar a história.', 'Go back to the fire to start the story again.');
    }
  }
  call() {
    super.call();
    // A tap on the actual lid plays a note. Dragging still turns the box.
    const box = this.root.querySelector('.call-model');
    const button = this.root.querySelector('[data-song="tap"]');
    let start;
    box.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button===0) start = event;
    });
    box.addEventListener('pointermove', event => {
      if (start && Math.hypot(event.clientX-start.clientX,event.clientY-start.clientY)>8) start = null;
    });
    box.addEventListener('pointercancel', () => { start = null; });
    box.addEventListener('pointerup', event => {
      if (start?.pointerId===event.pointerId && !button.disabled) button.click();
      start = null;
    });
  }
  act(op, value) {
    this.sound.init();
    if (this.film) {
      this.film.action(op);
      if (op === 'pause') this.film.pauseButton.title = this.film.pauseButton.getAttribute('aria-label');
      return;
    }
    if (op.startsWith('tune-')) {
      this.state.voice = op.slice(5);
      this.sound.play('skill');
      if (this.retuning) return this.choose('gate');
      return this.play('garden', () => this.advance('garden'));
    }
    if (op === 'tune') {
      this.retuning = true;
      return this.choose('tune', () => this.choose('gate'));
    }
    if (op === 'cross' || op === 'hard') {
      const id = op === 'cross' ? 'crossing' : 'encore';
      return this.play(id, () => this.advance(id));
    }
    if (op === 'gate') return this.choose('gate');
    if (op === 'cycle' || op === 'quiet') return this.finish(op);
    super.act(op,value);
  }
  finish(id, span) {
    this.play(id, () => this.advance(id), span);
  }
  pause() {
    if (this.film) return this.act('pause');
    if (!this.isCast || !this.portrait.active) return;
    this.held = !this.held;
    // Preserve the live waveform and sample offset through a portrait pause.
    if (this.held) this.sound.ctx?.suspend().catch(()=>{});
    else this.sound.init();
    const root = this.portrait.root;
    root.classList.toggle('frozen', this.held);
    const btn = root.querySelector('[data-op=pause]');
    btn.innerHTML = icon(this.held?'Play':'Pause');
    btn.title = this.held ? L('Continuar','Resume') : L('Pausar','Pause');
    btn.setAttribute('aria-label', btn.title);
  }
  skip(delta) {
    if (delta === 1 && this.film) return this.film.finish();
    if (this.path || this.index+delta < 0) return;
    this.discard();
    if (this.index+delta >= this.items.length) return this.exit(true);
    this.roll(this.index+delta);
  }
  discard() {
    if (this.film) {
      this.film.cut();
      this.film.closed = true;
      this.film = this.onFilmEnd = null;
    }
    this.portrait.root.classList.remove('frozen');
    this.portrait.close();
    if (this.held) this.sound.init();
    this.held = false;
  }
  exit(finished=false) {
    this.discard();
    this.retuning = false;
    this.finished = finished;
    this.sound.stop();
    super.close();
  }
  tick(dt) {
    if (document.hidden) return;
    if (this.portrait.active) {
      if (this.held) return;
      this.sound.update({mode:'film',seals:this.state.seals});
      this.portrait.frame(dt);
      if (!this.portrait.active) this.advance();
    } else if (this.active) {
      this.sound.update(this.arrangement);
      this.frame(dt);
    }
  }
}
