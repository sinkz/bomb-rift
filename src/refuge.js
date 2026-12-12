import { pixelArt, portraitArt } from './pixel-art.js';
import { formatNumber } from './i18n.js';
import { RESOURCES, TALENTS, GEAR, SLOTS, OUTFITS, CONTRACTS, rankInfo, rewardsReady, nextReward, claimRankGift, canAfford, startingStats, buyTalent, resetTalents, useGear, useOutfit, claimContract, contractProgress, useSigil } from './legacy.js';
import { synergyList } from './draft.js';
import { constellation } from './constellation.js';
import { skillArt } from './skill-art.js';
import { SKILLS } from './skills.js';
import { rpgArt } from './rpg-art.js';
import { bookMarkup } from './field-book.js';
import { sheet } from './pixel-atlas.js';
import { CRESTS, ownsCrest, wearCrest } from './crests.js';

export function resourceCost(cost, prefix = '') {
  return Object.entries(cost).map(([key, value]) => `<span style="--resource-color:${RESOURCES[key].color}" title="${RESOURCES[key].name}">${rpgArt(key)}<b>${prefix}${value}</b><small>${RESOURCES[key].name}</small></span>`).join('');
}
// Compare whole loadouts, so swapping out an item also exposes its lost bonuses.
const metrics = [
  ['damage','Dano'], ['range','Alcance'], ['capacity','Bombas'], ['maxHp','Vida'],
  ['armor','Proteção',100,'%'], ['step','Intervalo',1000,' ms'], ['dashMax','Esquiva',1,' s'],
  ['fuse','Pavio',1,' s'], ['magnet','Atração'], ['ward','Escudo'],
  ['vampire','Cura / abate'], ['salvageBonus','Sucata',100,'%'],
];
export function gearDeltas(meta, gear) {
  const now = startingStats(meta);
  const after = startingStats({...meta,loadout:{...meta.loadout,[gear.slot]:gear.id}});
  return metrics.flatMap(([stat,label,scale=1,unit='']) => {
    if (now[stat] === after[stat]) return [];
    const value = n => formatNumber(n * scale,{maximumFractionDigits:2}) + unit;
    const better = (after[stat] > now[stat]) !== ['dashMax','step'].includes(stat);
    return [{stat,label,from:value(now[stat]),to:value(after[stat]),tone:stat==='fuse'?'neutral':better?'gain':'loss'}];
  });
}

export class Refuge {
  constructor(meta, { icon }) {
    this.meta = meta;
    this.icon = icon;
    this.tab = 'talents';
    this.rack='dyes';
    this.slot = 'core';
  }

  html() {
    const m = this.meta, rank = rankInfo(m.legacyXp), stats = startingStats(m);
    const outfit = OUTFITS.find(o => o.id === m.outfit);
    const tabs = [
      ['talents','Sprout','Talentos'], ['gear','Swords','Loja'], ['inventory','Bomb','Mochila'],
      ['skills','BookOpen','Grimório'], ['outfits','Sparkles','Visual'],
      ['contracts','Target','Contratos'], ['bestiary','Skull','Bestiário'],
    ];
    const statsStrip = `<div class="refuge-stats">${[
      ['Heart',stats.maxHp,'VIDA'], ['Flame',stats.damage,'DANO'],
      ['Expand',stats.range,'ALCANCE'], ['Bomb',stats.capacity,'BOMBAS'],
    ].map(([id,value,label]) => `<span>${this.icon(id)}<b>${value}</b><small>${label}</small></span>`).join('')}</div>
      <dl class="refuge-secondary-stats">
        <div><dt>Proteção</dt><dd>${Math.round(stats.armor * 100)}%</dd></div>
        <div><dt>Esquiva</dt><dd>${formatNumber(stats.dashMax,{maximumFractionDigits:2})}s</dd></div>
        <div><dt>Atração</dt><dd>${Math.floor(stats.magnet)} ${Math.floor(stats.magnet) === 1 ? 'casa' : 'casas'}</dd></div>
        <div><dt>Cura / abate</dt><dd>+${stats.vampire}</dd></div>
      </dl>`;
    const armory = `<aside class="refuge-hero">
      <div class="refuge-avatar"><i></i>${portraitArt(m.outfit)}</div>
      <div class="refuge-rank"><strong>${rank.level >= 5 ? 'DESBRAVADOR' : rank.level >= 3 ? 'AVENTUREIRO' : 'ANDARILHO'}</strong></div>
      ${statsStrip}
      <div class="refuge-equipped">${Object.entries(SLOTS).map(([slot,label]) => {
        const g = GEAR.find(g => g.id === m.loadout[slot]);
        return `<button data-refuge-slot="${slot}" style="--gear-color:${g.color}">
          ${rpgArt(g.id)}<span><small>${label}</small><strong>${g.name}</strong></span>${this.icon('ChevronRight')}
        </button>`;
      }).join('')}</div>
    </aside>`;
    const panel = {
      talents:()=>this.talents(), gear:()=>this.gear(), inventory:()=>this.gear(true),
      skills:()=>this.skills(), outfits:()=>this.outfits(), contracts:()=>this.contracts(), bestiary:()=>this.bestiary(),
    };
    const mobileStats = ['gear','inventory'].includes(this.tab)
      ? `<details class="carried-stats"><summary>Atributos para a próxima fase</summary>${statsStrip}</details>` : '';
    return `<div class="refuge-shell" data-page="${this.tab}" style="--outfit:${outfit.color};--outfit-light:${outfit.light}">
      <header class="refuge-heading">
        <div class="refuge-identity">${portraitArt(m.outfit)}<div><h2 id="modal-title">Legado de Faísca</h2>
          <div class="rank-progress"><b>Ranque ${rank.level}</b><i><span style="width:${rank.level === 50 ? 100 : Math.min(100,rank.current/rank.next*100)}%"></span></i>${rank.level===50?'MAX':`${rank.current}/${rank.next} XP`}</div>
        </div></div>
        <div class="refuge-wallet">${resourceCost(Object.fromEntries(Object.keys(RESOURCES).map(k => [k, m[k]])))}</div>
      </header>
      <div class="refuge-layout">
        ${['talents','outfits','bestiary'].includes(this.tab)?'':armory}
        <section class="refuge-workshop">
          <nav class="refuge-tabs" aria-label="Seções do refúgio">${tabs.map(([id,icon,label]) => `
            <button data-refuge-tab="${id}" aria-pressed="${this.tab===id}" class="${this.tab===id?'active':''}">${this.icon(icon)}${label}${id==='contracts' && rewardsReady(m)?'<b class="reward-alert">!</b>':''}</button>`).join('')}
          </nav>
          <div class="refuge-content" data-view="${this.tab}">${mobileStats}${panel[this.tab]()}</div>
        </section>
      </div>
      <footer class="refuge-footer"><span>${this.icon('Shield')} Evoluções disponíveis na próxima fase · progresso salvo neste navegador</span>
        <button class="primary-button" data-action="close-modal">Preparado ${this.icon('ArrowRight')}</button>
      </footer>
    </div>`;
  }
  talents() {
    return constellation(this.meta, this.selection, this.icon, this.confirmReset);
  }
  rankChest() {
    const m = this.meta, next = nextReward(m), rank = rankInfo(m.legacyXp);
    if (!next) return '';
    const ready = next.rank <= rank.level;
    return `<section class="rank-cache">
      <div>${this.icon('Trophy')}<h3>Baú de ranque ${next.rank}</h3>
        <p>${ready?'Escolha uma recompensa permanente.':'Ganhe experiência ao concluir fases ou cair em combate.'}</p>
      </div>
      ${next.gifts.map((gift,i)=>`<button data-rank="${next.rank}" data-gift="${i}" ${ready?'':'disabled'}>${resourceCost(gift,'+')}</button>`).join('')}
    </section>`;
  }
  gear(ownedOnly = false) {
    const m = this.meta;
    const items = GEAR.filter(g => g.slot === this.slot && (!ownedOnly || m.gear.includes(g.id)));
    const cards = items.map(g => {
      const owned = m.gear.includes(g.id), equipped = m.loadout[g.slot] === g.id;
      const locked = !owned && rankInfo(m.legacyXp).level < g.rank;
      const affordable = owned || canAfford(m,g.cost);
      const action = equipped ? 'Equipado' : owned ? 'Equipar' : locked ? `REQUER RANQUE ${g.rank}` :
        affordable ? 'Forjar e equipar' : 'Faltam recursos';
      const deltas = gearDeltas(m,g).map(d => `<div class="${d.tone}">
        <span>${d.label}</span><span>${d.from} → <b>${d.to}</b></span></div>`).join('');
      return `<article class="gear-card ${equipped?'equipped':''}" style="--gear-color:${g.color}">
        <div class="gear-card-top">
          <small>${equipped?'EQUIPADO':owned?'NA SUA COLEÇÃO':`RECEITA · RANQUE ${g.rank}`}</small>
          ${this.icon(equipped?'Check':locked?'LockKeyhole':'Swords')}
        </div>
        <button class="gear-art" data-fit-item="${g.id}" aria-label="Provar ${g.name}" title="Provar equipamento">${rpgArt(g.id)}<small>Provar</small></button>
        <h4>${g.name}</h4><p>${g.desc}</p>
        <div class="gear-compare">${deltas}</div>
        <div class="recipe-cost">${owned?'<span>Troca gratuita entre fases</span>':resourceCost(g.cost)}</div>
        <button data-gear="${g.id}" ${equipped||locked||!affordable?'disabled':''}>${action}</button>
      </article>`;
    }).join('');
    return `<div class="workshop-intro"><div>
        <h3>${ownedOnly?'Mochila':'Seu arsenal, suas regras'}</h3>
        <p>Um núcleo, um par de botas e um talismã. Trocar peças já criadas é grátis.</p>
      </div></div>
      <div class="gear-slots">${Object.entries(SLOTS).map(([id,label])=>`<button data-refuge-slot="${id}" class="${this.slot===id?'active':''}" aria-pressed="${this.slot===id}">${label}</button>`).join('')}</div>
      <div class="gear-grid">${cards}</div>`;
  }
  skills() {
    return '<div class="workshop-intro"><div><small>SKILLS & DESPERTARES</small><h3>Seu próximo despertar</h3><p>Escolha a mesma habilidade cinco vezes para despertar seu poder. Um juramento mantido antecipa o despertar para a quarta escolha.</p></div></div><div class="skill-library">' + SKILLS.map(s => `<article style="--skill-color:${s.color}">${skillArt(s.id)}<div><small>${s.branch}</small><h4>${s.name}</h4><p>${s.desc}</p></div><div class="awakening">${s.mastery ? `<small>4ª COM JURAMENTO · 5ª SEM ELE</small><p><b>${s.mastery}</b></p><p>${s.awakening}</p>` : '<p>Consumível: cura imediata, sem despertar.</p>'}</div></article>`).join('') + '</div>' + synergyList();
  }
  outfits() {
    const m=this.meta;
    const medals=this.rack==='crests';
    const found=CRESTS.filter(c=>c.index && ownsCrest(m,c.id)).length;
    const badge=c=>c.index?sheet('guardian-art',c.index-1):portraitArt(m.outfit);
    const crests=CRESTS.map(c=>`<button data-crest="${c.id}" aria-pressed="${c.id===m.crest}"
      aria-label="${c.name}" title="${c.name}" style="--dye:${c.color};--dye-light:${c.color}">
      ${badge(c)}${m.crest===c.id?'<b>✓</b>':ownsCrest(m,c.id)?'':'<i>'+this.icon('LockKeyhole')+'</i>'}
    </button>`).join('');
    const crestDetails=CRESTS.map(c=>{
      const active=m.crest===c.id,owned=ownsCrest(m,c.id);
      return `<section class="dye-detail" data-crest-info="${c.id}" ${active?'':'hidden'}>
        <div class="dye-title"><span class="crest-icon">${badge(c)}</span>
          <div><small>${active?'EM USO':owned?'NA SUA COLEÇÃO':'PRÉVIA'}${c.boss?' · '+c.boss:''}</small>
            <h3>${c.name}</h3></div></div>
        <div class="dye-action">
          <div class="recipe-cost">${owned?'<span>Troca gratuita entre fases</span>':
            `<span><em>Vença o duelo da fase</em> ${String(c.stage).padStart(2,'0')}</span>`}</div>
          <button data-wear-crest="${c.id}" ${!owned||active?'disabled':''}>${active?'EM USO':owned?'EQUIPAR':'BLOQUEADO'}</button>
        </div></section>`;
    }).join('');
    const tabs=OUTFITS.map(o=>{
      const owned=m.outfits.includes(o.id);
      return `<button data-dye="${o.id}" aria-label="${o.name}" title="${o.name}" aria-pressed="${m.outfit===o.id}"
        style="--dye:${o.color};--dye-light:${o.light}">
        ${pixelArt('outfit-'+o.id)} ${m.outfit===o.id?'<b>✓</b>':owned?'':'<i>'+this.icon('LockKeyhole')+'</i>'}
      </button>`;
    }).join('');
    const dyes=OUTFITS.map(o=>{
      const owned=m.outfits.includes(o.id), active=m.outfit===o.id, affordable=canAfford(m,o.cost);
      return `<section class="dye-detail" data-details="${o.id}" ${active?'':'hidden'}>
        <div class="dye-title">${portraitArt(o.id)}<div><small>${active?'EM USO':owned?'NA SUA COLEÇÃO':'RECEITA'}</small>
          <h3>${o.name}</h3></div></div>
        <div class="dye-action">
          <div class="recipe-cost">${owned?'<span>Troca gratuita entre fases</span>':resourceCost(o.cost)}</div>
          <button data-outfit="${o.id}" ${active||!owned&&!affordable?'disabled':''}>${active?'EM USO':owned?'USAR TINTURA':affordable?'CRIAR TINTURA':'FALTAM RECURSOS'}</button>
        </div>
      </section>`;
    }).join('');
    const pieces=Object.keys(SLOTS).map(slot=>{
      const id=m.loadout[slot], item=GEAR.find(g=>g.id===id);
      return `<button data-try-slot="${slot}" title="${item.name}">${rpgArt(id)}<span>${item.name}</span></button>`;
    }).join('');
    return `<div class="dressing-room">
      <div class="turntable">
        <div class="fitting-model" role="group" tabindex="0" aria-label="Girar Faísca"></div>
        <div class="fitting-controls"><button data-spin="-1" aria-label="Girar para a esquerda">‹</button>
        <button data-spin="0" title="Girar Faísca">↻ <span>Girar</span></button>
        <button data-spin="1" aria-label="Girar para a direita">›</button></div>
      </div>
      <div class="dye-box">
        <div class="dye-heading rack-switch">
          <button data-rack="dyes" aria-pressed="${!medals}">Tinturas</button>
          <button data-rack="crests" aria-pressed="${medals}">Troféus</button>
          <small>${medals?found+' / '+(CRESTS.length-1):m.outfits.length+' / '+OUTFITS.length}</small>
        </div>
        <div class="dye-strip" role="group" aria-label="Tinturas" ${medals?'hidden':''}>${tabs}</div>
        <div aria-live="polite" ${medals?'hidden':''}>${dyes}</div>
        <div class="dye-strip crest-strip" role="group" aria-label="Troféus" ${medals?'':'hidden'}>${crests}</div>
        <div aria-live="polite" ${medals?'':'hidden'}>${crestDetails}</div>
        <div class="fitting-tools">
          <div class="dye-heading"><h4>Provar equipamento</h4><button data-fit-reset hidden>Restaurar</button></div>
          <div class="try-row">${pieces}</div>
          <div class="try-info" aria-live="polite">
            <span>Toque nas peças para provar sem gastar.</span><button data-refuge-tab="gear">Loja ›</button>
          </div>
        </div>
      </div>
    </div>`;
  }
  contracts() {
    return `<div class="workshop-intro"><div><small>CADA EXPEDIÇÃO CONTA.</small><h3>Histórias com recompensa</h3><p>Objetivos acumulam progresso entre fases, mesmo nas tentativas em que você cai.</p></div></div>${this.rankChest()}<div class="contract-grid">${CONTRACTS.map(c=>{const done=this.meta.contracts.includes(c.id),n=contractProgress(this.meta,c),ready=n>=c.goal;return `<article class="contract-card ${done?'claimed':''}"><span class="contract-art" style="--skill-color:#e4c28e">${skillArt('contract-' + c.id)}</span><div><h4>${c.name}</h4><p>${c.desc}</p><div class="contract-progress"><span style="width:${Math.min(100,n/c.goal*100)}%"></span></div><small>${Math.min(n,c.goal)} / ${c.goal}</small></div><div class="contract-reward"><div class="recipe-cost">${resourceCost(c.reward,'+')}</div><button data-contract="${c.id}" ${done||!ready?'disabled':''}>${done?'RECEBIDO':ready?'RESGATAR':'EM ANDAMENTO'}</button></div></article>`;}).join('')}</div><div class="resource-guide">${Object.entries(RESOURCES).map(([key,r])=>`<div style="--resource-color:${r.color}">${rpgArt(key)}<span><strong>${r.name}</strong><p>${r.tip}</p></span></div>`).join('')}</div>`;
  }
  bestiary() { return bookMarkup(); }
  act(button) {
    const d=button.dataset;
    if (!('refugeReset' in d)) this.confirmReset = false;
    if ('refund' in d) { this.confirmReset = true; return { changed:false }; }
    if ('keep' in d) return { changed:false };
    if (d.inspect) { this.selection = d.inspect; return { changed:false }; }
    if (d.invest) return this.act({dataset:{[TALENTS.some(t=>t.id===d.invest)?'talent':'sigil']:d.invest}});
    if (d.gift !== undefined) return {changed:claimRankGift(this.meta,Number(d.rank),Number(d.gift)),message:'Recompensa guardada no refúgio.'};
    if (d.rack) { this.rack=d.rack; return {changed:false}; }
    if (d.wearCrest) return {changed:wearCrest(this.meta,d.wearCrest),message:'Capacete preparado para a próxima fase.'};
    if (d.fitItem) { this.tab='outfits'; this.fitting=d.fitItem; return {changed:false}; }
    if (d.refugeTab) { this.tab=d.refugeTab; return { changed:false }; }
    if (d.refugeSlot) { if(this.tab !== 'inventory') this.tab='gear';this.slot=d.refugeSlot;return { changed:false }; }
    if ('refugeReset' in d) this.confirmReset = false;
    if ('refugeReset' in d) return { changed:resetTalents(this.meta), message:'Talentos reorganizados. Todos os recursos foram devolvidos.' };
    if (d.talent) return { changed:buyTalent(this.meta,d.talent),message:'Talento aprendido. Ativo na próxima fase.' };
    if (d.gear) return { changed:useGear(this.meta,d.gear),message:'Equipamento preparado para a próxima fase.' };
    if (d.sigil) return { changed:useSigil(this.meta,d.sigil), message:this.meta.sigil?'Selo preparado. Use com Q na próxima fase.':'Selo desequipado.' };
    if (d.outfit) return { changed:useOutfit(this.meta,d.outfit),message:'Tintura preparada. Sua próxima expedição já tem uma nova cor.' };
    if (d.contract) return { changed:claimContract(this.meta,d.contract),message:'Contrato concluído. Recompensa adicionada à sua bolsa.' };
    return null;
  }
}
