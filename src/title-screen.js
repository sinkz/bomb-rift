import { setHTML } from './i18n.js';
import { rewardsReady, TALENTS, talentStatus } from './legacy.js';
import title from './assets/overdrive/title.webp';
import './title-screen.css';
import { musicKey } from './story/camp.js';

// Solid ink shapes stay legible at the smallest title menu size.
const marks = {
  atlas: 'M5 2 23 12 5 22Z',
  workshop: 'M12 0 17 5 12 10 7 5ZM5 10 9 14 5 18 1 14ZM19 10 23 14 19 18 15 14ZM11 9H13V19L17 15 19 17 12 24 5 17 7 15 11 19Z',
  refuge: 'M0 12 12 1 24 12 22 14 20 12V22H14V15H10V22H4V12L2 14ZM15 2H19V7L15 4Z',
  ranking: 'M5 2H19V4H23V7Q23 13 17 13L14 16V19H18L19 22H5L6 19H10V16L7 13Q1 13 1 7V4H5ZM5 6H3Q3 11 6 11ZM19 6 18 11Q21 11 21 6Z',
  settings: 'M9 1H15L16 4 19 6 22 6 24 11 21 13 21 15 22 18 18 22 15 20 12 21 10 24 5 22 5 19 3 16 0 15 0 9 3 8 5 5 5 3ZM12 7A5 5 0 1 0 12.01 7Z',
  guide: 'M1 3Q7 2 11 5V22Q6 19 1 20ZM23 3Q17 2 13 5V22Q18 19 23 20Z',
  fullscreen: 'M2 2H10V5H5V10H2ZM14 2H22V10H19V5H14ZM2 14H5V19H10V22H2ZM14 19H19V14H22V22H14Z',
  music: 'M9 5 22 2V17A4 3.6 0 1 1 19 13.5V7L12 8.7V19A4 3.6 0 1 1 9 15.5Z',
};
export const mark = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${marks[id]}"/></svg>`;
const choices = [
  ['atlas', 'Jogar'], ['workshop', 'Talentos'], ['refuge', 'Refúgio'], ['ranking', 'Ranking'], ['settings', 'Opções'],
];

export function titleScreen(root, game, memory) {
  const meta = game.meta;
  const live = game.expedition && !game.expedition.ended;
  const ready = TALENTS.some(item => talentStatus(meta, item).available);
  const rewards = rewardsReady(meta);
  setHTML(root, `<div class="title-stage">
    <div class="title-paint" aria-hidden="true"><i class="wick"></i><i class="heartstone"></i></div>
    <div class="ash-field" aria-hidden="true">${Array.from({ length: 32 }, (_, i) =>
      `<i style="left:${(i * 47) % 100}%;--at:${(i * 17) % 90}%;--drift:${i % 4 * 26 + 28}px;animation-delay:-${i * .93}s;animation-duration:${3 + i % 6}s"></i>`).join('')}</div>
    <div class="title-column">
      <h1><img src="${title}" alt="Bomb Rift" draggable="false"><span>O último refúgio</span></h1>
      <nav aria-label="Menu principal">${choices.map(([id, label], i) => `
        <button data-action="${id}" class="title-pick${i === 0 ? ' selected' : ''}">
          ${mark(id)}<span>${!i && live ? 'Continuar' : label}</span>
          ${(id === 'workshop' && ready || id === 'refuge' && rewards) ? '<b>!</b>' : ''}
        </button>`).join('')}
      </nav>
    </div>
    <div class="title-foot">
      <button data-action="guide">${mark('guide')} Como jogar</button>
      ${musicKey(memory)}
      <div class="title-tools"><button data-action="music" aria-label="Trilha musical" title="Trilha musical">${mark('music')}</button>
        <button data-action="fullscreen" aria-label="Tela cheia" title="Tela cheia">${mark('fullscreen')}</button></div>
    </div></div>`);
}
