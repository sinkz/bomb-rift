import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/barlow-condensed/latin-900-italic.css';
import '@fontsource/oxanium/latin-700.css';
import '@fontsource/oxanium/latin-800.css';
import '../../src/encounters.css';
import { setLocale } from '../../src/i18n.js';
import { lang, local as L } from '../../src/story/assets.js';
import { cast, story } from './program.js';
import { Projector, tools } from './projector.js';
import { Mix } from './sound.js';
import { Refuge, explanation } from './echoes.js';
import { control } from './icons.js';
import { collectionName, render, paint, featureRival, storyIndex, choices, script, rivalIndex, endCard } from './catalog.js';
import './style.css';

const $ = selector => document.querySelector(selector);
const app = $('#app'), dialog = $('#library');
const sound = new Mix(), refuge = new Refuge();
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const anchors = {story:'historia',cast:'rivais',echoes:'ecos'};
function updateMotion() { document.body.classList.toggle('reduced-motion',motion.matches); }
updateMotion();
motion.addEventListener('change',updateMotion);

let tab = 'story', role = 0, actors, clips;
let panel = null, returnPanel = null, lastFocus, returnFocus;
const projector = new Projector(sound, exitFilm);
const anim = () => motion.matches?'instant':'smooth';
const focus = node => node?.focus({preventScroll:true});

function resizeStrip() {
  const strip = $('.strip');
  if (!strip) return;
  $('[data-op="left"]').disabled = strip.scrollLeft <= 1;
  $('[data-op="right"]').disabled = strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 2;
}
function screen(section, language=lang()) {
  const scroll = tab === section ? $('.strip')?.scrollLeft : 0;
  tab = section;
  setLocale(language==='en'?'en':'pt-BR');
  document.title = 'BOMB RIFT · '+collectionName()+' — '+L('Todas as cenas','All cutscenes');
  actors = cast();
  clips = actors.flatMap(a => a.clips);
  render(app,tab,actors,role,sound);
  const strip = $('.strip');
  if (strip) {
    strip.scrollLeft = scroll || 0;
    strip.addEventListener('scroll',resizeStrip,{passive:true});
    resizeStrip();
    if (tab==='cast') revealActor();
  } else refuge.mount();
}
function revealActor() {
  const btn = $('.rival-tile[aria-pressed=true]');
  btn?.scrollIntoView({block:'nearest',inline:'nearest',behavior:anim()});
}
function selectActor(index) {
  role = Number(index);
  featureRival(app, actors[role]);
  revealActor();
}

function library(which, reset=true) {
  if (!dialog.open) lastFocus = document.activeElement;
  panel = which;
  const [heading, content] = ({
    scenes:[L('Todas as cenas','All scenes'),storyIndex],
    actors:[L('Vozes dos rivais','Rival voices'),()=>rivalIndex(actors,role,true)],
    lore:[L('A Fenda e os ecos','The Rift and its echoes'),explanation],
    forks:[L('Escolhas','Choices'),choices],
    script:[L('Roteiro','Script'),script],
    end:[L('Fim da sessão','End of screening'),()=>endCard(projector.last,projector.path)],
  })[which];
  dialog.dataset.panel = which;
  dialog.innerHTML = `<header>
    ${['forks','script'].includes(which)?control('index','ArrowLeft',L('Todas as cenas','All scenes')):''}
    <h2 id="library-title">${heading}</h2>
    ${control('dismiss','X',L('Fechar','Close'))}</header>
    <div class="inside">${content()}</div>`;
  paint(dialog);
  if (!dialog.open) dialog.showModal();
  if (reset) focus(dialog.querySelector('[data-op=dismiss]'));
}
function dismiss() {
  dialog.close();
  dialog.replaceChildren();
  panel = null;
  if (lastFocus?.isConnected) focus(lastFocus);
  lastFocus = null;
}

function show(mode,items) {
  returnPanel = null;
  if (dialog.open) {
    if (panel!=='end') returnPanel = {panel, top:$('.inside').scrollTop, focus:document.activeElement?.dataset};
    dismiss();
  }
  returnFocus = document.activeElement;
  projector.start(mode,items);
}
function exitFilm(player) {
  focus(returnFocus);
  if (player.finished && (player.path || player.mode==='all')) {
    library('end');
  } else if (returnPanel) {
    const {panel,top,focus:source} = returnPanel;
    library(panel);
    $('.inside').scrollTop = top;
    const remembered = [...dialog.querySelectorAll('button')].find(button =>
      ['line','watch','fork','op'].some(key=>source?.[key] && button.dataset[key]===source[key]));
    focus(remembered);
  }
  returnPanel = null;
}
function updateTools() {
  for (const el of document.querySelectorAll('.media-tools')) el.innerHTML = tools(sound);
}
async function fullScreen() {
  if (!document.fullscreenEnabled) return;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    // Some embedded browsers expose fullscreen but reject file documents.
  }
}
document.addEventListener('fullscreenchange',updateTools);
dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss();});
dialog.addEventListener('click',event=>{
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dismiss();
});

function op(name, button) {
  switch (name) {
    case 'index': return library(tab==='cast'?'actors':'scenes');
    case 'actor': return library('actors');
    case 'lore': case 'forks': case 'script': return library(name);
    case 'dismiss': return dismiss();
    case 'all': return tab==='cast'?show('cast',clips):show('all',story);
    case 'voices': return show('cast',actors[role].clips);
    case 'path': return show('path',['opening']);
    case 'mute':
      sound.toggle();
      updateTools();
      if (button) focus($(projector.running?'.screen-tools [data-op=mute]':'.utilities [data-op=mute]'));
      return;
    case 'full': return fullScreen();
    case 'left': case 'right': {
      const strip = $('.strip');
      const step = strip.children[1].offsetLeft-strip.children[0].offsetLeft;
      strip.scrollBy({left:(name==='left'?-1:1)*step*Math.max(1,Math.floor(strip.clientWidth/step)),behavior:anim()});
      return;
    }
    case 'exit': return projector.exit();
    case 'previous': return projector.skip(-1);
    case 'restart': return projector.skip(0);
    case 'next': return projector.skip(1);
    case 'pause': return projector.pause();
  }
}

// Give the director its own data-song buttons. Handle exhibition controls
// first so that a mute or a replay isn't mistaken for an intro skip.
document.addEventListener('click',event=>{
  const b = event.target.closest('button');
  if (!b || b.disabled || b.hasAttribute('data-song')) return;
  const d = b.dataset;
  event.stopPropagation();
  if (d.op) return op(d.op,b);
  if (d.tab || d.lang) {
    if (d.tab!==tab || d.lang) screen(d.tab||tab,d.lang||lang());
    if (d.tab && location.hash!=='#'+anchors[tab]) location.hash = anchors[tab];
    focus($(d.lang?'[data-lang="'+d.lang+'"]':'nav [aria-current]'));
  } else if (d.watch) show('single',[d.watch]);
  else if (d.fork) show('path',[d.fork]);
  else if (d.line) show('cast',[clips.find(c=>c.id===d.line)]);
  else if (d.actor != null) {
    if (role===Number(d.actor)) library('actors');
    else selectActor(d.actor);
  } else if (d.person != null) {
    selectActor(d.person);
    library('actors',false);
    focus($('[data-person="'+role+'"]'));
  } else if (d.echo != null) {
    sound.init();
    refuge.touch(b,sound);
  }
},true);

document.addEventListener('keydown',event=>{
  if (event.ctrlKey || event.altKey || event.metaKey || dialog.open) return;
  const {code, target} = event;
  const button = target.closest('button');
  if (code === 'KeyM' || code === 'KeyF') {
    event.preventDefault();
    if (!event.repeat) op(code==='KeyM'?'mute':'full');
    return;
  }
  if (projector.running) {
    if (code==='Escape') {
      event.preventDefault();
      if (!event.repeat) projector.exit();
      return;
    }
    if (code==='Tab') return;
    if (button && ['Enter','Space','NumpadEnter'].includes(code)) {
      if (event.repeat) event.preventDefault();
      return;
    }
    if (!projector.isCast && !projector.film) return projector.key(event);
    const keys = {KeyP:'pause',Space:'pause',KeyN:'next',KeyB:'previous',
      ArrowLeft:'previous',ArrowRight:'next',Enter:'next'};
    if (!keys[code]) return;
    event.preventDefault();
    if (event.repeat) return;
    if (projector.film && code.startsWith('Arrow') && !event.shiftKey) {
      return projector.act(code==='ArrowLeft'?'prev':'next');
    }
    return op(keys[code]);
  }
  if (['ArrowRight','ArrowLeft'].includes(code)) {
    const group = target.closest('nav, .locale, .strip');
    if (!group) return;
    event.preventDefault();
    const options = [...group.querySelectorAll('button')];
    const next = options[options.indexOf(button)+(code==='ArrowRight'?1:-1)];
    if (next) {
      focus(next);
      next.scrollIntoView({block:'nearest',inline:'nearest',behavior:anim()});
      if (next.dataset.actor != null) selectActor(next.dataset.actor);
    }
  }
});
document.addEventListener('visibilitychange',()=>{
  if (!document.hidden) return;
  if (projector.film && !projector.film.hold || projector.portrait.active && !projector.held) projector.pause();
  sound.stop();
});
let previous = 0;
function tick(now) {
  const dt = previous ? Math.min(.2,(now-previous)/1000):0;
  previous = now;
  if (projector.running) projector.tick(dt);
  else if (tab==='echoes' && !dialog.open && !document.hidden) refuge.tick(dt);
  requestAnimationFrame(tick);
}
function tabFromLink() {
  return Object.keys(anchors).find(key=>anchors[key]===location.hash.slice(1)) || 'story';
}
window.addEventListener('hashchange',()=>{
  const section = tabFromLink();
  if (section===tab) return;
  if (projector.running) projector.exit();
  if (dialog.open) dismiss();
  screen(section);
});
screen(tabFromLink(),'pt');
window.addEventListener('resize',resizeStrip);
requestAnimationFrame(tick);
