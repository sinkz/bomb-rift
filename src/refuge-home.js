import { setHTML, insertHTML, formatNumber } from './i18n.js';
import { stageFor } from './campaign.js';
import { rankInfo, rewardsReady, TALENTS, talentStatus } from './legacy.js';
import { refugeArt as art } from './refuge-art.js';
import { sparkPortrait } from './cloth-dye.js';
import { CampModel } from './camp-model.js';
import { refugeLife } from './refuge-life.js';
import './refuge-home.css';
import './podium.css';
import { drawLeaders, handleLeaders } from './podium.js';
import { titleScreen, mark } from './title-screen.js';
import { sheet } from './pixel-atlas.js';
import { difficultyName } from './expedition-ui.js';
import { musicKey, campMemories } from './story/camp.js';

const stations = [
  ['workshop','ui-Swords','Talentos','B'], ['inventory','skill-capacity','Mochila','I'],
  ['contracts','ui-Target','Contratos','C'], ['bestiary','ui-Skull','Bestiário','H'],
  ['ranking','ui-Trophy','Ranking','R'],
];
const supplies = [['shards','Essências'], ['scrap','Sucata'], ['cores','Núcleos']];
const key = letter => `<kbd aria-hidden="true">${letter}</kbd>`;
const pad = n => String(n).padStart(2, '0');

function playerPlate(meta) {
  const rank = rankInfo(meta.legacyXp);
  const maxed = rank.level === 50;
  const title = rank.level >= 5 ? 'DESBRAVADOR' : rank.level >= 3 ? 'AVENTUREIRO' : 'ANDARILHO';
  return `<button class="haven-player" data-action="outfits" title="Personalizar Faísca">
    <span class="haven-portrait">${sparkPortrait(meta.outfit)}</span>
    <span class="haven-id">
      <span><strong>Faísca</strong> <b>NV. ${pad(rank.level)}</b></span>
      <span class="haven-xp"><i style="width:${maxed ? 100 : Math.min(100,rank.current/rank.next*100)}%"></i></span>
      <span><span>${title}</span> <em>${maxed ? 'MAX' : `${rank.current} / ${rank.next} XP`}</em></span>
    </span>
  </button>`;
}

function campHud(meta) {
  return `<header class="haven-hud">
    <button data-action="title" class="haven-return" title="Menu principal" aria-label="Menu principal">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 4 12 11 19M4 12H21" stroke="currentColor" stroke-width="3" fill="none"/></svg>
    </button>
    ${playerPlate(meta)}
    <h1>Refúgio</h1>
    <div class="haven-purse">${supplies.map(([id, label]) =>
      `<span title="${label}">${art('resource-'+id)}<span class="haven-sr">${label}</span>${formatNumber(meta[id], meta[id] >= 10000 ? {notation:'compact', maximumFractionDigits:1} : {})}</span>`).join('')}</div>
    <div class="haven-tools">
      ${[['guide','Como jogar'],['music','Trilha musical'],['settings','Configurações']].map(([action,label])=>
        `<button data-action="${action}" title="${label}" aria-label="${label}">${mark(action)}</button>`).join('')}
    </div>
  </header>`;
}

function campDock(game) {
  const meta = game.meta, stage = stageFor(Math.max(1,meta.unlockedStage));
  const alerts = { contracts:rewardsReady(meta), workshop:TALENTS.some(t => talentStatus(meta,t).available) };
  return `<footer class="haven-deck">
    <nav class="haven-dock" aria-label="Menu do refúgio">${stations.map(([action,id,label,hotkey]) =>
      `<button data-action="${action}" aria-keyshortcuts="${hotkey}">
        ${art(id)}<span>${label}</span>${key(hotkey)}${alerts[action] ? '<b class="haven-alert">!</b>' : ''}
      </button>`).join('')}
    </nav>
    <section class="next-run" style="--world-color:${stage.world.color}">
      <span class="haven-island" aria-hidden="true">${sheet('island-art',stage.worldIndex)}</span>
      <div class="haven-destination">
        <span><b>Fase ${pad(stage.number)}</b><i>${difficultyName(game.difficulty)}</i></span>
        <h2>${stage.world.name}</h2><p>${stage.name}</p>
      </div>
      <button data-action="start">${mark('atlas')}<span>${game.expedition && !game.expedition.ended ? 'CONTINUAR EXPEDIÇÃO' : 'INICIAR EXPEDIÇÃO'}</span></button>
    </section>
  </footer>`;
}

export class LaunchScreen {
  constructor(game, atlas, ranking, memory=null) {
    Object.assign(this, { game, atlas, ranking, memory });
    insertHTML(document.querySelector('#app'), 'beforeend', '<section id="launch" class="refuge-home" aria-label="Refúgio de Faísca" hidden></section>');
    this.root = document.querySelector('#launch');
    this.title = true;
    handleLeaders(this.root);
    const pick = e => {
      const button = e.target.closest('.title-pick');
      if (!button || button.classList.contains('selected')) return;
      this.root.querySelector('.title-pick.selected')?.classList.remove('selected');
      button.classList.add('selected');
      this.root.dispatchEvent(new CustomEvent('menu-move',{bubbles:true}));
    };
    this.root.addEventListener('focusin', pick);
    this.root.addEventListener('pointerover', pick);
    this.root.addEventListener('click', e => {
      if (e.target.closest('#hero-interact')) this.life?.next();
      if (e.target.closest('#water')) this.life?.invite('water');
      const visitor=e.target.closest('button.camp-spirit');
      if (visitor) this.life?.greet(Number(visitor.dataset.echo));
    });
  }
  async refreshLeaders() {
    const host = this.root.querySelector('.title-stage, #hub');
    if (!host || this.root.hidden || !this.ranking?.config?.available) return;
    const rows = await this.ranking.topFive();
    if (host.isConnected && !this.root.hidden) drawLeaders(host, rows);
  }
  show(title = this.title) {
    this.title = title;
    this.atlas.hide(); this.root.hidden = false; this.root.inert = false;
    document.body.classList.add('in-launch');
    this.atlas.selected = Math.max(1, this.game.meta.unlockedStage || 1);
    this.render();
    this.root.querySelector(title ? '.title-pick' : '.next-run button').focus({ preventScroll: true });
  }
  hide() { this.root.hidden = true; this.root.inert = true; document.body.classList.remove('in-launch'); }
  frame(now, reduced) { if (!this.title && !this.root.hidden) this.life?.frame(now, reduced); }
  render() {
    if (this.title) {
      this.life = null;
      titleScreen(this.root, this.game, this.memory);
      this.refreshLeaders();
      return;
    }
    const hero = this.root.querySelector('#hero');
    const meta = this.game.meta;
    this.memory?.sync();
    // Keep the animator and the current pose when returning from a station.
    setHTML(this.root, `<div id="hub">
      ${campHud(meta)}
      <div class="haven-scene">
        ${campMemories(this.memory)}
        ${musicKey(this.memory,true)}
        <div class="haven-lights" aria-hidden="true">
          <i class="haven-fire"></i><i class="haven-portal"></i>
          ${Array.from({length:26}, (_,i) =>
            `<i class="haven-mote" style="left:${15+(i*47)%71}%;top:${26+(i*13)%51}%;animation-duration:${3+i%5}s;animation-delay:-${i*.53}s"></i>`).join('')}
        </div>
        <button class="haven-sign haven-shop" data-action="shop" aria-keyshortcuts="L">${art('gear-salvager')}<span>Loja</span>${key('L')}</button>
        <button class="haven-sign haven-map" data-action="atlas" aria-keyshortcuts="M">${art('part-compass')}<span>Mapa</span>${key('M')}</button>
        <button class="haven-sign" id="water" aria-label="Regar as flores com Faísca">${art('ui-Sprout')}<span>Regar flores</span><span class="haven-short">Regar</span></button>
        <div id="hero">
          <div class="hero-shadow" aria-hidden="true"></div>
          <div id="hero-sprite" aria-hidden="true">${sparkPortrait(meta.outfit)}</div>
          <button id="hero-interact" aria-label="Brincar com Faísca" title="Toque para chamar o passarinho, ler, cochilar ou comemorar"></button>
          <span id="hero-thought" aria-hidden="true">Uma pausa. Só uma.</span>
        </div>
      </div>
      ${campDock(this.game)}
    </div>`);
    if (hero) this.root.querySelector('#hero').replaceWith(hero);
    else {
      this.campModel ??= new CampModel(this.arena);
      this.life = refugeLife(this.root, this.campModel);
    }
    this.campModel.dress(meta,this.root.querySelector('.haven-portrait'),this.memory);
    this.life.notice(this.memory?.state.echoes?.total);
    this.refreshLeaders();
  }
}
