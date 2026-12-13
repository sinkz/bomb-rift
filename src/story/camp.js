import { local as L } from './assets.js';
import './camp.css';

// A small diegetic progress display. The six teeth on the winding key light
// independently, so a visitor can see how far the song is from completion.
const keyArt=`<svg viewBox="0 0 42 40" aria-hidden="true" class="music-key" fill="none">
  <g transform="rotate(-38 21 20)" stroke="#341835" stroke-linejoin="round" stroke-width="2">
    <path d="M18 18H24V29H30V33H24V38H18Z" fill="#f49422"/>
    <path d="M21 6C13-5 1 5 5 14Q8 22 18 19L21 23L24 19Q35 22 38 13C41 4 28-4 21 6Z" fill="#ffda5f"/>
    <circle cx="12.5" cy="11" r="4.1" fill="#092442"/><circle cx="30" cy="11" r="4.1" fill="#092442"/>
    <path d="M21 11L25 15L21 19L17 15Z" fill="#6efaf0"/>
    <path d="M20 23V35M10 5L15 5M28 5L32 5" stroke="#fff3a3" stroke-width="1.7"/>
  </g></svg>`;
export function musicKey(memory,camp=false) {
  if(!memory) return '';
  const {seals,arcade}=memory.state;
  const title=camp?L('Caixa de música','Music box'): L('A Última Canção','The Last Song');
  return `<button translate="no" data-action="song" aria-keyshortcuts="N"
    aria-label="${title} · ${seals.length}/6" class="song-link ${camp?'haven-sign':'title-song'}${memory.complete?' is-whole':''}">
    ${keyArt}<span>${title}<i aria-hidden="true">${Array.from({length:6},(_,i)=>`<u class="${i<seals.length?'lit':''}"></u>`).join('')}</i></span>
    ${camp?'<kbd>N</kbd>':arcade?'<em>Arcade</em>':''}</button>`;
}

const scatter=n=>{const v=Math.sin(n*12.23+.26)*45617.2;return v-Math.floor(v);};
function flowers(i) {
  // Gather blossoms at the edges of the paving, leaving Spark's walk free.
  const [cx,cy]=[[37.7,57],[30.6,53.5],[42.9,61.6],[50,58.5],[32.5,60.5]][i%5];
  const left=(cx+(scatter(i)-.5)*6.1).toFixed(2), top=(cy+(scatter(i+41)-.5)*3.6).toFixed(2);
  return `<i class="song-bud" style="left:${left}%;top:${top}%;width:${(.34+.43*scatter(i+62)).toFixed(2)}%;animation-delay:-${i*.37}s"></i>`;
}
export function campMemories(memory) {
  if (!memory) return '';
  const {seals,encoreWins}=memory.state;
  const bloom=seals.includes('garden') ? Array.from({length:memory.restored?29:9},(_,i)=>flowers(i)).join(''):'';
  const coffee=L('Tomar café com Lume','Have coffee with Lume');
  const cups=L('A terceira caneca','The third cup');
  const table=encoreWins
    ? `<button id="song-table" translate="no" data-action="third" aria-label="${cups}" title="${cups}"><span aria-hidden="true">♫</span></button>`
    : '';
  const cameo=`<div class="hero-shadow"></div><canvas id="lume-model" aria-hidden="true"></canvas>`;
  const lume=memory.restored
    ? `<button id="lume" translate="no" data-action="coffee" aria-label="${coffee}" title="${coffee}">${cameo}<span aria-hidden="true">♪</span></button>`
    : memory.complete?`<div id="lume" class="spectral" aria-hidden="true">${cameo}</div>`:'';
  return `<div aria-hidden="true" class="camp-memories${memory.complete?' whole':''}">
    ${seals.includes('ruins')?'<i class="song-prop song-seat"></i>':''}
    ${seals.includes('abyss')?'<i class="song-prop song-picture"></i>':''}
    ${seals.includes('forge')&&!encoreWins?'<i class="song-prop song-mugs"></i>':''}
    ${seals.includes('storm')?'<i class="song-prop song-case"></i>':''}
    ${bloom}
    ${memory.restored?'<i class="song-sunrise"></i>':''}
  </div>${lume}${table}`;
}
