// Development-only fixture. Render the real hand without touching a saved run.
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/barlow-condensed/latin-900-italic.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource/barlow/latin-800.css';
import '../src/style.css';
import '../src/game-hud.css';
import '../src/juice.css';
import '../src/pixel-art.css';
import '../src/mastery.css';
import '../src/pixel-interface.css';
import '../src/overdrive.css';
import '../src/draft.css';
import { Game, seededRandom } from '../src/game.js';
import { skillById } from '../src/skills.js';
import { draftMarkup } from '../src/draft.js';
import { setHTML, getLocale, setLocale, LOCALE_KEY } from '../src/i18n.js';

const hands = [
  ['capacity','magnet','speed'], ['power','range','health'], ['fuse','dash','heal'],
  ['vampire','ward','alchemy'], ['chain','shrapnel','frost'], ['afterglow','range','heal'],
];
const controls = document.querySelector('#qa-controls');
const host = document.querySelector('#qa-skills');
host.id = 'modal-root';
controls.innerHTML = `<label>Idioma <select id="qa-language"><option value="pt-BR">Português</option><option value="en">English</option></select></label>
  <label>Cartas <select id="qa-page">${hands.map((hand,i) => `<option value="${i}">${hand.join(' / ')}</option>`).join('')}</select></label>
  <label>Momento <select id="qa-turn"><option value="first">Primeira melhoria</option><option value="oath">Juramento</option><option value="final">Despertar</option></select></label>`;
document.querySelector('#qa-language').value = getLocale();
const style = document.createElement('style');
style.textContent = `body {overflow:auto}
  #qa-controls {display:flex; flex-wrap:wrap; justify-content:center; gap:12px; padding:10px}
  #qa-controls select {padding:6px; background:#101d3c; color:#fff; border:1px solid #7ac4ff}
  #modal-root {display:grid; place-items:center; padding:6px; position:relative}
  #modal-root .modal-upgrade {margin:auto; max-height:none!important; overflow:visible}`;
document.head.append(style);

function render() {
  // Switching the QA preview's language should not change the player's preference.
  const saved = localStorage.getItem(LOCALE_KEY);
  setLocale(document.querySelector('#qa-language').value);
  if (saved == null) localStorage.removeItem(LOCALE_KEY);
  else localStorage.setItem(LOCALE_KEY, saved);
  const game = new Game({ random:seededRandom(42) });
  game.start(1);
  game.player.hp = 65;
  const turn = document.querySelector('#qa-turn').value;
  const cards = hands[Number(document.querySelector('#qa-page').value)];
  const picks = turn === 'first' ? [] : turn === 'oath' ? ['power'] : Array(3).fill(cards[0]);
  for (const id of picks) {
    game.level++;
    game.openUpgrade();
    game.offers = [skillById(id)];
    game.chooseSkill(id);
  }
  game.level++;
  game.openUpgrade();
  game.offers = cards.map(skillById);
  setHTML(host, `<section class="modal modal-upgrade wide">${draftMarkup(game)}</section>`);
}
controls.addEventListener('change',render);
render();
