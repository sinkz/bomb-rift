import { difficultyPicker } from './expedition-ui.js';
import { pixelArt } from './pixel-art.js';
import { refugeArt as art } from './refuge-art.js';
import { setHTML, insertHTML } from './i18n.js';
import { WORLDS, stageFor, relicById, CAMPAIGN_LENGTH } from './campaign.js';
import { skillArt } from './skill-art.js';
import { challengerFor } from './champions.js';
import { FRENZIES } from './frenzy.js';

export const bossArt = world => pixelArt('guardian-' + world.id, 'boss-portrait ' + world.id);

export class Atlas {
  constructor(game, { icons, bossSources }) {
    Object.assign(this, { game, icons }); this.selected=Math.max(1,game.meta.unlockedStage||1);
    insertHTML(document.querySelector('#app'),'beforeend','<section id="atlas" class="pixel-atlas" aria-label="Mapa dos mundos" hidden></section>');
    this.root=document.querySelector('#atlas');
    this.root.addEventListener('click',e=>{
      const b=e.target.closest('button'); if (!b || b.disabled || b.dataset.lockHint) return;
      if(b.hasAttribute('data-taunt')) { const portrait=this.root.querySelector('.boss-preview'); portrait.classList.remove('taunting'); void portrait.offsetWidth; portrait.classList.add('taunting'); this.root.dispatchEvent(new CustomEvent('guardian-taunt',{bubbles:true})); return; }
      if (b.dataset.difficulty) { if(game.setDifficulty(b.dataset.difficulty)){this.selected=1;this.render();this.root.querySelector('[data-action="start"]')?.focus({preventScroll:true});this.root.dispatchEvent(new CustomEvent('difficulty-change',{bubbles:true}));} return; }
      const kind=['stage','world','cycle'].find(key=>b.dataset[key]!==undefined); if(!kind)return;
      if(kind==='stage')this.selected=Number(b.dataset.stage);
      if(kind==='world') {const first=this.stage.cycle*CAMPAIGN_LENGTH+Number(b.dataset.world)*3+1;this.selected=Math.min(first+2,Math.max(first,game.meta.unlockedStage));}
      if(kind==='cycle')this.selected=Math.max(1,(this.stage.cycle+Number(b.dataset.cycle))*CAMPAIGN_LENGTH+1);
      const selector=`[data-${kind}="${b.dataset[kind]}"]`;this.render();this.root.querySelector(selector)?.focus({preventScroll:true});
    });
  }
  get stage(){return stageFor(this.selected);}
  hide(){this.root.hidden=true;this.root.inert=true;document.body.classList.remove('in-atlas');}
  show(stage=this.selected){this.selected=stage;this.root.hidden=false;this.root.inert=false;document.body.classList.add('in-atlas');this.render();this.root.querySelector('[data-action="start"], [data-action="atlas"]').focus({preventScroll:true});}
  render() {
    const s = this.stage, w = s.world, game = this.game, rival = challengerFor(s);
    const unlocked = Math.max(1,game.meta.unlockedStage), locked = s.number !== unlocked;
    const stages = [1,2,3].map(n => stageFor(s.worldIndex * 3 + n));
    const active = game.expedition && !game.expedition.ended;
    const lives = active ? game.lives : 1, points = active ? game.expeditionScore : 0;
    const objective = {hunt:'Vença o campeão', chase:'Reduza o guardião a 30% de vida', duel:'Derrote o guardião'}[s.kind];
    const pad = n => String(n).padStart(2,'0');
    this.root.style.setProperty('--world-color',w.color);
    this.root.style.setProperty('--sky-shift', [0,148,-58,-123,174,-28][s.worldIndex] + 'deg');
    setHTML(this.root,`<div class="journey">
      <header class="journey-head">
        <button class="atlas-back" data-action="home" aria-label="Voltar">‹</button>
        <h1>Atlas das fendas</h1>
        ${difficultyPicker(game)}
        <div class="journey-stats">
          <span title="Vidas restantes nesta tentativa">${art('ui-HeartPulse')}${lives}</span>
          <span title="Pontuação acumulada">${art('ui-Trophy')}${points}</span>
          <span title="Fase liberada">${art('part-compass')}${pad(unlocked)}/${CAMPAIGN_LENGTH}</span>
        </div>
      </header>
      <nav class="destinations" aria-label="Mundos">${WORLDS.map((world,i)=>`
        <button data-world="${i}" aria-pressed="${i===s.worldIndex}" aria-label="${world.name}" style="--tone:${world.color}">
          ${art('map-'+world.id)}<span>${world.name}</span>
          ${i*3+1>unlocked ? art('ui-LockKeyhole','dest-lock') : ''}
        </button>`).join('')}</nav>
      <div class="journey-split">
        <section class="itinerary">
          <div class="route-name"><small>MUNDO ${pad(s.worldIndex+1)}</small><h2>${w.name}</h2></div>
          <div class="isle">
            ${sheet('island-art',s.worldIndex)}
            <svg viewBox="0 0 100 100" class="journey-trail" aria-hidden="true" preserveAspectRatio="none">
              <path d="M17,67Q34,70 50,50 T83,33" stroke="#0b102b" stroke-width="3.2" fill="none"/>
              <path d="M17,67Q34,70 50,50 T83,33" stroke="#fff2c2" stroke-width=".85" stroke-dasharray="1.3 1.5" fill="none"/>
            </svg>
            ${stages.map(st=>`<button class="waypoint${st.number>unlocked?' future':''}" data-stage="${st.number}" aria-pressed="${st.number===s.number}" aria-label="Fase ${st.number}: ${st.name}${st.number>unlocked?', bloqueada, ver prévia':''}">
              <b>${st.number<unlocked?'✓':pad(st.number)}</b>${st.number>unlocked?art('ui-LockKeyhole'):''}
              <small>${st.name}</small></button>`).join('')}
          </div>
        </section>
        <aside class="guardian">
          <button class="boss-preview" data-taunt aria-label="Ver apresentação" title="Ver apresentação">
            ${sheet(s.miniboss ? 'guardian-art champion-art' : 'guardian-art',s.worldIndex)}
          </button>
          <div class="guardian-bio"><small>${rival.title}</small><h2>${rival.name}</h2>
            <button data-taunt title="Ver apresentação"><b aria-hidden="true">▶</b> “${rival.line}”</button>
            <p>${rival.tip}</p>
          </div>
        </aside>
      </div>
      <div class="briefing">
        <div class="mission"><small>FASE ${pad(s.number)} · <span>${s.number<unlocked?'CONQUISTADA':locked?'BLOQUEADA':objective}</span></small>
          <h3>${s.name}</h3><p>${s.description}</p>
          <div class="mission-spoils">${art('resource-shards')}+${s.reward} ${art('resource-cores')}+1
            <span>${art('ui-Timer')}2 MIN</span> <span>${s.width}×${s.height}</span>
          </div>
        </div>
        <div class="mission-tips">
          <small>Frenesi · ${FRENZIES[w.id].name}</small><p>${w.mechanic}</p>
          <div>${w.loot.map(id=>{const r=relicById(id);return `<span title="${r.name}: ${r.desc}">${skillArt('relic-'+id)}</span>`;}).join('')}</div>
        </div>
        <div class="mission-actions">
          <button class="primary-button" data-action="${locked?'atlas':'start'}">${locked?`Voltar à fase ${pad(unlocked)}`:'Entrar na fenda'} <span>›</span></button>
          <div class="mission-shortcuts">
            <button data-action="practice" title="${s.miniboss?'Enfrentar agora, sem alterar o progresso':'Treinar o salto do guardião'}">${art('ui-Target')} Treino</button>
            ${s.miniboss?'<button data-action="echo" title="Treinar o segundo golpe" aria-label="Treinar o segundo golpe"><i class="echo-meter" aria-hidden="true"></i>Eco</button>':'<button data-action="solo" title="Treinar o solo do guardião" aria-label="Treinar o solo do guardião"><i class="level-meter" aria-hidden="true"></i>Solo</button>'}
            ${s.kind==='chase'?'<button data-action="strike" title="Treinar golpe e perseguição" aria-label="Treinar golpe e perseguição">Golpe</button>':''}
            <button data-action="workshop" aria-label="Talentos">${art('ui-Swords')} <span>Talentos</span></button>
          </div>
        </div>
      </div>
    </div>`);
    this.icons();
  }
}

// Two rows of three, arranged in campaign order.
export const sheet = (name, index) =>
  `<span class="${name}" aria-hidden="true" style="background-position:${index%3*50}% ${Math.floor(index/3)*100}%"></span>`;
