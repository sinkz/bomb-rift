import logo from '../../src/assets/overdrive/title.webp';
import { lang, local as L, still } from '../../src/story/assets.js';
import { CHAPTERS } from '../../src/story/script.js';
import { actorName } from '../../src/story/cinema.js';
import { sheet } from '../../src/pixel-atlas.js';
import { icon, control } from './icons.js';
import { chapter, pad, story, storyArt, title, duration } from './program.js';
import { tools } from './projector.js';
import { refugeView } from './echoes.js';

export const collectionName = () => L('A última canção','The last song');
const play = icon('Play');
const words = (pt1,pt2,en1,en2) => `${L(pt1,en1)}<br><em>${L(pt2,en2)}</em>`;
const poster = actor => sheet('guardian-art'+(actor.guardian?'':' champion-art'),actor.world);
const spark = () => `<div class="dust" aria-hidden="true">${Array.from({length:24},(_,i)=>
  `<i style="--x:${(i*47)%99}%;--y:${40+i*19%53}%;--d:-${i*17%60/8}s;--t:${4+i%6}s"></i>`).join('')}</div>`;

export function paint(root) {
  for (const el of root.querySelectorAll('[data-art]'))
    el.style.backgroundImage = 'url("'+still(el.dataset.art)+'")';
}

function rail(cast) {
  const tiles = cast ? cast.map(c => `
    <button class="tile rival-tile" data-actor="${c.role}" aria-pressed="false" style="--tone:${c.color}">
      <span class="art" data-art="${c.clips[0].stage.world.id}"></span>
      ${poster(c)}<span class="serial">${pad(c.role+1)}</span>
      <span class="tile-title">${c.name}</span>
    </button>`) : story.map((id,i)=>`
    <button class="tile story-tile" data-watch="${id}" aria-label="${pad(i+1)} · ${title(id)}">
      <span class="art" data-art="${storyArt(id)}"></span>
      <span class="serial">${pad(i+1)}</span><span class="play-tile">${play}</span>
      <span class="tile-title">${title(id)}</span>
    </button>`);
  return `<section class="rail" aria-labelledby="rail-heading">
    <header><h2 id="rail-heading">${cast ? L('Rivais','Rivals') : L('Cenas','Scenes')}
      <span>${tiles.length}</span></h2><div class="line"></div>
      <button class="catalog-index" data-op="index">${icon('LayoutGrid')} ${cast?L('Todas as falas','All lines'):L('Ver todas','View all')}</button>
      ${control('left','ChevronLeft',L('Voltar na lista','Scroll back'))}
      ${control('right','ChevronRight',L('Avançar na lista','Scroll forward'))}
    </header>
    <div class="strip">${tiles.join('')}</div>
  </section>`;
}

function storyView() {
  return `<div class="poster">
      <div class="key-art" data-art="duet"></div>${spark()}
      <div class="feature">
        <div class="overline"><span class="signal"></span>${story.length} ${L('cenas　·　3 finais','scenes　·　3 endings')}</div>
        <h1>${words('A última','canção','The last','song')}</h1>
        <p>${L('Toda vez que Faísca acorda, a cadeira de Lume está vazia. Os seis guardiões sabem por quê.',
          'Every time Spark wakes up, Lume’s chair is empty. The six guardians know why.')}</p>
        <div class="actions">
          <button class="action gold" data-op="all">${play} ${L('Assistir a todas','Play all scenes')}</button>
          <button class="action outline" data-op="path">${icon('Route')} ${L('Fazer escolhas','Make choices')}</button>
        </div>
      </div>
    </div>${rail()}`;
}

export function featureRival(root, actor) {
  const {name,color,subtitle,place,guardian,clips} = actor;
  const view = root.querySelector('.poster');
  view.style.setProperty('--tone', color);
  view.innerHTML = `
    <div class="key-art" data-art="${clips[0].stage.world.id}"></div>
    <div class="rival-halo"></div><div class="rival-hero">${poster(actor)}</div>${spark()}
    <div class="feature">
      <div class="overline">${icon('AudioLines')} ${place} · ${guardian?L('Guardião','Guardian'):L('Minichefe','Miniboss')}</div>
      <h1>${name}</h1><h2>${subtitle}</h2>
      <p>“${clips[0].line}”</p>
      <div class="actions">
        <button class="action gold" data-op="actor">${icon('List')} ${L('Ver','View')} ${clips.length} ${L('falas','lines')}</button>
        <button class="action outline" data-op="all">${play} ${L('Ouvir as 60','Play all 60')}</button>
      </div>
    </div>`;
  paint(view);
  for (const button of root.querySelectorAll('[data-actor]')) {
    button.setAttribute('aria-pressed',Number(button.dataset.actor)===actor.role);
  }
}

export function render(root, tab, actors, role, sound) {
  const sections = [['story','Clapperboard',L('História','Story')], ['cast','AudioLines',L('Rivais','Rivals')],
    ['echoes','Ghost',L('Ecos da Fenda','Rift echoes')]];
  root.dataset.tab = tab;
  root.innerHTML = `<header class="topline">
    <button class="brand" data-tab="story" aria-label="Bomb Rift"><img src="${logo}" alt="Bomb Rift"></button>
    <nav aria-label="${L('Coleção','Collection')}">
      ${sections.map(([id,glyph,label])=>`<button data-tab="${id}" ${id===tab?'aria-current="page"':''}>${icon(glyph)}${label}</button>`).join('')}
    </nav>
    <div class="utilities">
      <div class="locale" role="group" aria-label="${L('Idioma','Language')}">
        ${['pt','en'].map(code=>`<button lang="${code}" data-lang="${code}" aria-label="${code==='pt'?'Português':'English'}" aria-pressed="${code===lang()}">${code.toUpperCase()}</button>`).join('')}
      </div>
      <div class="media-tools">${tools(sound)}</div>
    </div>
  </header>
  ${tab==='story' ? storyView() : tab==='cast' ? '<div class="poster"></div>'+rail(actors) : refugeView()}`;
  paint(root);
  if (tab==='cast') featureRival(root,actors[role]);
}

export function storyIndex() {
  return `<div class="index-actions">
    <button class="mini" data-op="all">${play} ${L('Assistir a todas','Play all scenes')}</button>
    <button class="mini" data-op="forks">${icon('Route')} ${L('Ir para uma escolha','Jump to a choice')}</button>
    <button class="mini" data-op="script">${icon('BookOpen')} ${L('Roteiro','Script')}</button>
    </div><div class="chapters">
    ${story.map((id,i)=>`<button data-watch="${id}">
      <span class="index-art" data-art="${storyArt(id)}"><span>${pad(i+1)}</span></span>
      <span class="description"><small>${chapter(id)}</small><b>${title(id)}</b></span>
      <time>0:${pad(duration(id))}</time>${play}</button>`).join('')}
    </div>`;
}

export function script() {
  return `<div class="transcript">${story.map((id,i) => `<section>
    <button class="mini" data-watch="${id}">${play} ${pad(i+1)} · ${title(id)}</button>
    ${CHAPTERS[id].cues.filter(c => c.role != null).map(c =>
      `<p><b>${actorName(c.role)}</b>${c[lang()]}</p>`).join('')}</section>`).join('')}</div>`;
}

export function choices() {
  const points = [
    ['tune','abyss',L('Que voz eu afino?','Which voice should I tune?'),L('Nyxara · Memória 03','Nyxara · Memory 03')],
    ['gate','mirror',L('Dar mais uma volta ou atravessar?','Wind it again or cross over?'),L('Após os seis selos','After all six seals')],
    ['decision','lastnote',L('O que fica de nós?','What do we leave behind?'),L('Depois do duelo','After the duel')],
    ['bonus','zero',L('Aceitar o bis?','Play the encore?'),L('Após o epílogo','After the epilogue')],
  ];
  return `<p class="dialog-note">${L('Escolha um ponto de partida. Esta versão pula os combates e não altera seu progresso no jogo.',
    'Pick a starting point. This edition skips combat and leaves your game progress untouched.')}</p>
    <div class="chapters choices">${points.map(([id,art,name,label]) => `<button data-fork="${id}">
    <span class="index-art" data-art="${art}"></span><span class="description"><small>${label}</small><b>${name}</b></span>
    ${icon('Route')}</button>`).join('')}</div>`;
}

export function rivalIndex(actors,selected,all) {
  const actor = actors[selected];
  return `<div class="index-actions">
      <button class="mini" data-op="voices">${play} ${L('Ouvir','Play')} ${actor.name}</button>
      <button class="mini" data-op="all">${icon('AudioLines')} ${L('Ouvir as 60','Play all 60')}</button>
    </div>
    <div class="roster">${actors.map(a=>`<button data-person="${a.role}" aria-pressed="${selected===a.role}">${a.name}</button>`).join('')}</div>
    <div class="voice-list" style="--tone:${actor.color}">
      <h3>${actor.name}<small>${actor.place} · ${actor.subtitle}</small></h3>
      ${actor.clips.map(c=>`<button data-line="${c.id}">${play}<b>${c.label}</b><span>“${c.line}”</span></button>`).join('')}
    </div>
    ${all ? `<p class="dialog-note">${L('18 apresentações, 36 provocações e 6 falas de fuga. As fugas são reproduzidas com o retrato do guardião.',
      '18 introductions, 36 taunts and 6 retreat lines. Retreats play over a portrait of the guardian.')}</p>` : ''}`;
}

export function endCard(id, path) {
  const image = id==='coffee'?'dawn':storyArt(id);
  return `<section class="ending" data-art="${image}">
    <small class="overline">${icon('Music')} ${path?chapter(id):collectionName()}</small>
    <h3>${path?title(id):L('Fim da sessão','End of screening')}</h3>
    <div class="actions"><button class="action gold" data-op="forks">${icon('Route')} ${L('Explorar escolhas','Explore choices')}</button>
    <button class="action outline" data-op="dismiss">${icon('ArrowLeft')} ${L('Voltar','Back')}</button></div></section>`;
}
