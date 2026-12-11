import { BRANCHES, TALENTS, RESOURCES, rankInfo, talentLevel, talentStatus, seloStatus, branchComplete, sigilRecharge, startingStats } from './legacy.js';
import { selosDoRamo } from './sigils.js';
import { skillArt } from './skill-art.js';
import { rpgArt } from './rpg-art.js';
import { formatNumber } from './i18n.js';

const decimal = value => formatNumber(value, { maximumFractionDigits: 2 });

function definitions(meta, branch) {
  const nodes = TALENTS.filter(t => t.branch === branch.id).map((t, i) => ({
    ...t, state: talentStatus(meta, t), art: 'talent-' + t.id, x: 50, y: 14 + i * 31,
  }));
  for (const [i, seal] of selosDoRamo(branch.id).entries()) {
    const state = seloStatus(meta, seal);
    const parent = nodes.find(n => n.id === seal.requer[0]);
    nodes.push({
      ...seal, seal: true, requires: seal.requer, branch: seal.ramo, name: seal.nome,
      state: { ...state, cost: seal.custo }, x: i ? 83 : 17, y: Math.max(parent.y + 12, i ? 59 : 28),
    });
  }
  return nodes;
}

const invested = n => n.state.comprado || n.state.level > 0;
const locked = n => n.state.reason.startsWith('REQUER');

function lane(meta, branch, nodes, selected, icon) {
  const carrying = nodes.some(n => n.state.equipado);
  const complete = branchComplete(meta, branch.id);
  const paths = nodes.filter(n => n.requires).map(n => {
    const parent = nodes.find(p => p.id === n.requires[0]);
    const bend = n.seal ? `L${n.x} ${parent.y + 5}` : '';
    return `<path class="${invested(n) ? 'lit' : locked(n) ? 'pending' : ''}" d="M${parent.x} ${parent.y} ${bend} L${n.x} ${n.y}"/>`;
  }).join('');
  const stars = nodes.map(n => {
    const { level, equipado, comprado, available } = n.state;
    const label = n.seal ? equipado ? 'EQUIPADO' : comprado ? '✓' : 'Q' : `${level}/${n.max}`;
    const name = `${n.name} · ${label}${n.state.reason?' · '+n.state.reason:''}`;
    return `<button class="star${n.seal?' seal':''}${invested(n)?' lit':''}${locked(n)?' pending':''}${available&&!comprado?' available':''}${equipado?' equipped':''}"
      data-inspect="${n.id}" data-${n.seal?'sigil':'talent'}="${n.id}" style="left:${n.x}%;top:${n.y}%" aria-pressed="${n.id === selected}" aria-label="${name}" title="${name}">
        <span class="star-art">${skillArt(n.art)}</span>
        ${locked(n)?`<i class="node-lock">${icon('LockKeyhole')}</i>`:''}
        <b>${equipado?'EQUIPADO · Q':label}</b>${n.seal?'':`<span class="star-name">${n.name}</span>`}
      </button>`;
  }).join('');
  return `<section class="talent-branch${carrying?' carrying':''} star-lane" style="--tone:${branch.color}">
    <h4>${branch.name}${complete?' ✦':''}</h4>
    <div class="constellation"><svg class="star-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>${stars}</div>
  </section>`;
}

// Use the same stat calculation as the next arena, including equipped gear.
function statPreview(meta, node) {
  if (node.seal) return `<strong>${decimal(sigilRecharge(meta,node))} s</strong><small>RECARGA</small>`;
  const metrics = {
    power:['damage','DANO'], reach:['range','ALCANCE'], stock:['capacity','BOMBAS'],
    health:['maxHp','VIDA'], armor:['armor','Proteção',100,'%'], siphon:['vampire','Cura / abate'],
    stride:['step','Intervalo',1000,' ms'], dash:['dashMax','Esquiva',1,' s'], magnet:['magnet','Atração'],
  };
  const [key, label, scale = 1, suffix = ''] = metrics[node.id];
  const value = m => decimal(startingStats(m)[key] * scale) + suffix;
  const next = { ...meta, talents: { ...meta.talents } };
  const capped = node.state.level >= node.max;
  if (!capped) (['power','health'].includes(node.id) ? next : next.talents)[node.id]++;
  return `<strong>${capped?'':`<span>${value(meta)} → </span>`}${value(next)}</strong><small>${label}</small>`;
}

function inspect(meta, node) {
  const s = node.state, rank = rankInfo(meta.legacyXp).level;
  const complete = branchComplete(meta, node.branch);
  const req = node.requires && TALENTS.find(t => t.id === node.requires[0]);
  const maxed = s.level >= node.max;
  const button = s.equipado ? 'Desequipar' : s.comprado ? 'Equipar' : maxed ? 'Dominado' :
    !s.available ? locked(node) ? 'Bloqueado' : 'Faltam recursos' : node.seal ? 'Forjar e equipar' : 'Evoluir +1';
  const wallet = s.comprado || maxed ? '' : Object.entries(s.cost).map(([key, cost]) => `
    <span title="${RESOURCES[key].tip}" class="${meta[key] < cost?'short':''}">${rpgArt(key)}${meta[key]} / ${cost}</span>`).join('');
  return `<aside class="star-details" aria-live="polite" style="--tone:${BRANCHES.find(b=>b.id===node.branch).color}">
    <div class="star-image">${skillArt(node.art)}</div>
    <small>${node.seal?'SELO · Q':`TALENTO · ${s.level} / ${node.max}`}</small>
    <h3>${node.name}</h3><p>${node.desc}</p>
    <div class="star-stat">${statPreview(meta,node)}</div>
    ${node.seal?`<p class="seal-combo">${node.sinergia}</p>`:''}
    <div class="star-price">
      ${s.comprado || maxed ? '' : `<div class="star-gates">
        <span class="${rank>=node.rank?'met':''}">Ranque ${node.rank}</span>
        ${req?`<span class="${talentLevel(meta,req.id)>=node.requires[1]?'met':''}">${req.name} ${node.requires[1]}</span>`:''}
      </div>`}
      ${wallet?`<div class="star-cost">${wallet}</div>`:''}
      <button class="primary-button" data-invest="${node.id}" ${s.available || s.comprado ? '' : 'disabled'}>${button}</button>
    </div>
    <div class="branch-perk${complete?' lit':''}">✦ ${complete?'Ramo completo':'Aprenda os três talentos'} <span>−20% de recarga nos selos deste ramo</span></div>
  </aside>`;
}

export function constellation(meta, selection, icon, confirmReset) {
  const branches = BRANCHES.map(b => definitions(meta,b)), nodes = branches.flat();
  const selected = nodes.find(n => n.id === selection) || nodes.find(n => n.state.equipado)
    || nodes.find(n => !n.seal && n.state.available) || nodes[0];
  const total = TALENTS.reduce((n,t) => n + talentLevel(meta,t.id), 0);
  return `<section class="star-chart">
    <div class="star-map">
      <div class="star-lanes">${BRANCHES.map((b,i)=>lane(meta,b,branches[i],selected.id,icon)).join('')}</div>
      <div class="star-legend"><span><b>Q</b> SELOS · EQUIPE UM</span>
        ${confirmReset ? '<button data-keep>Cancelar</button><button data-refuge-reset>Confirmar reembolso</button>' :
          `<button data-refund ${total?'':'disabled'}>${icon('RotateCcw')} Reorganizar · 100% de volta</button>`}
      </div>
    </div>
    ${inspect(meta,selected)}
  </section>`;
}
