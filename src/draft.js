import { SYNERGIES, masteryProgress, skillById, synergyFor } from './skills.js';
import { skillArt, skillPreview } from './skill-art.js';
import { pixelIcon } from './pixel-art.js';
import { momentoDeJurar } from './oath.js';

export function synergyList(activeIds) {
  const entries = activeIds ? SYNERGIES.filter(s => activeIds.includes(s.id)) : SYNERGIES;
  if (!entries.length) return '';
  return `<section class="duos"><h3>${activeIds?'Duplas ativas':'Duplas de habilidades'}</h3>
    ${entries.map(s=>`<div class="duo" style="--skill-color:${s.color}">
      <div>${s.skills.map(skillArt).join('')}</div>
      <div><strong>${s.name}</strong><small>${s.skills.map(id=>skillById(id).name).join(' + ')}</small><p>${s.desc}</p></div>
    </div>`).join('')}</section>`;
}

function card(game, skill, i) {
  const level = (game.skillLevels[skill.id] || 0) + 1;
  const pair = synergyFor(game, skill.id);
  const combo = SYNERGIES.find(s=>s.skills.includes(skill.id));
  const partner = skillById(combo?.skills.find(id=>id!==skill.id));
  const active = game.synergies.includes(combo?.id);
  return `<button class="draft-card${pair?' paired':''}" data-skill="${skill.id}" style="--skill-color:${skill.color};--order:${i}" aria-keyshortcuts="${i+1}">
    <span class="draft-top"><kbd>${i+1}</kbd><span>${skill.branch}</span><b>NV. ${level}</b></span>
    <span class="draft-art">${skillArt(skill.id)}</span>
    <span class="draft-name">${skill.name}</span>
    <span class="draft-description">${skill.desc}</span>
    ${skillPreview(game,skill.id)}
    ${masteryProgress(game,skill.id)}
    ${partner?`<span class="draft-pair" style="--tone:${combo.color}">${skillArt(partner.id)}
      <span>${pair ? `<b>✦ ${pair.name}</b> ${pair.desc}` : active ? `<b>✓ ${combo.name}</b>${partner.name}` : `<span>Combina com</span><b>${partner.name}</b>`}</span>
    </span>`:''}
  </button>`;
}

export function draftMarkup(game) {
  const oath = momentoDeJurar(game);
  const heading = oath ? 'A quem você jura?' : 'Escolha seu poder';
  const cost = game.rerollCost;
  return `<div class="draft-title"><span>${game.upgradeCost?'FORJA':`NÍVEL ${game.level}`}</span>
      <h2 id="modal-title">${heading}</h2></div>
    ${oath?'<p>Escolha uma habilidade e ela sempre voltará. Se mantiver o juramento, ela desperta na quarta escolha.</p>':''}
    <div class="draft-hand">${game.offers.map((s,i)=>card(game,s,i)).join('')}</div>
    <div class="draft-actions"><span>${pixelIcon('Gem')} ${game.crystals} cristais</span>
      <button class="secondary-button" data-action="reroll" ${game.canReroll?'':'disabled'}>
        <kbd>R</kbd> Sortear novamente <b>${cost ? `${cost} ${pixelIcon('Gem')}` : 'Grátis'}</b>
      </button>
    </div>`;
}
