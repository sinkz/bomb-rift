import { DIFFICULTIES, difficultyKeys, difficultyUnlocked } from '../shared/expedition.js';
import { pixelIcon } from './pixel-art.js';

const difficultyNames = {easy:'Fácil', medium:'Médio', hard:'Difícil'};
export const difficultyName = id => Object.hasOwn(difficultyNames,id) ? difficultyNames[id] : difficultyNames.easy;

export function lifeShop(game) {
  if (!game.expedition || game.expedition.ended) return '';
  const capped = game.lives >= 3, soldOut = game.expedition.purchases >= 3;
  return `<section class="life-shop"><div>${pixelIcon('HeartPulse')}<b>${game.lives} ${game.lives === 1 ? 'VIDA' : 'VIDAS'}</b><small>Uma vida extra mantém você nesta fase. Sem vidas, a tentativa volta à fase 1.</small></div><button class="secondary-button" data-action="buy-life" ${capped || soldOut || game.crystals < game.lifeCost ? 'disabled' : ''}>${capped ? 'VIDAS NO MÁXIMO' : soldOut ? 'ESTOQUE ESGOTADO' : `${pixelIcon('Plus')} VIDA EXTRA · ${game.lifeCost} ${pixelIcon('Gem')}`}</button><small>Máximo de 3 vidas e 3 compras por tentativa. Cada mundo concluído concede uma vida.</small></section>`;
}
export function difficultyPicker(game) {
  const active = game.expedition && !game.expedition.ended;
  const info = [
    'Desafio original', '+55% vida · +40% dano', '+130% vida · +85% dano',
  ];
  const requirements = [
    '', 'Termine a campanha no Easy para liberar Medium.', 'Termine a campanha no Medium para liberar Hard.',
  ];
  return `<section class="difficulty-picker${active ? ' locked' : ''}" aria-label="Dificuldade">
    <div><b>${active ? 'DIFICULDADE' : 'ESCOLHA O DESAFIO'}</b></div>
    <div class="difficulty-options">${difficultyKeys.map((id,i) => {
      const locked = !difficultyUnlocked(game.meta,id);
      const hint = active ? 'Tentativa em andamento. A dificuldade fica fixa até o encerramento.' : locked ? requirements[i] : info[i];
      return `<button data-difficulty="${id}" aria-pressed="${game.difficulty === id}" title="${hint}"
        ${active ? 'disabled' : locked ? `aria-description="${hint}" data-lock-hint="${hint}"` : ''}>
        <b>${locked ? pixelIcon('LockKeyhole') : ''}${DIFFICULTIES[id].label}</b>
        <small>× ${(DIFFICULTIES[id].score/100).toFixed(2)} PTS</small>
        <span>${info[i]}</span>
      </button>`;
    }).join('')}</div>
    <p>${active ? 'Tentativa em andamento. A dificuldade fica fixa até o encerramento.' : 'Cada tentativa começa na fase 1. Seus upgrades permanentes ficam.'}</p>
    <small>A tentativa fica nesta aba. Recarregar inicia uma nova tentativa.</small>
  </section>`;
}
