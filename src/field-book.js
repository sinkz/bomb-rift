import { ENEMY_NAMES, ENEMY_TACTICS, WORLDS, stageFor } from './campaign.js';
import { CHAMPIONS } from './champions.js';
import { BOSS_MOVES } from './boss-mechanics.js';
import { skillArt } from './skill-art.js';
import { sheet } from './pixel-atlas.js';

const techniques = {
  slime:'Cerco', ember:'Investida', beetle:'Marcha de ferro', wisp:'Orbe da maré',
  spore:'Chuva de esporos', weaver:'Teia', oracle:'Cura em grupo', mimic:'Emboscada',
};
const family = ['Horda','Minichefes','Guardiões'];
const index = n => String(n+1).padStart(2,'0');

function challenger(world,i,mini) {
  const id = world.id, page = mini ? CHAMPIONS[id] : null;
  return {
    type:mini?'sentinel':'boss', family:mini?1:2, world:id,
    stage:stageFor(i*3+(mini?1:3)), color:world.color,
    role:mini?page.title:world.title, name:mini?page.name:world.boss,
    move:mini?page.strike:BOSS_MOVES[id].find(m=>m.signature).name,
    tip:mini?page.tip:world.bossAttack,
    art:sheet('guardian-art'+(mini?' champion-art':''),i),
  };
}

export const fieldBook = [
  ...Object.entries(techniques).map(([type,move])=>({
    ...ENEMY_TACTICS[type], name:ENEMY_NAMES[type], type, move, family:0,
    art:skillArt('enemy-'+type),
  })),
  ...WORLDS.map((w,i)=>challenger(w,i,true)),
  ...WORLDS.map((w,i)=>challenger(w,i,false)),
];

export function bookMarkup() {
  return `<section class="field-book" style="--swatch:#9d72eb;--tint:#efd8ff">
    <div class="turntable study-pedestal">
      <b class="study-folio" aria-hidden="true"></b>
      <div class="study-portrait"></div>
      <div class="fitting-model" tabindex="0" aria-label="Girar modelo" role="group"></div>
      <button data-study-solo hidden><i class="level-meter" aria-hidden="true"></i><span></span></button>
      <div class="study-beats" aria-hidden="true" hidden><i></i><i></i><i></i><i></i></div>
      <div class="fitting-controls">
        <button data-spin="-1" aria-label="Girar para a esquerda">‹</button>
        <button data-spin="0">Girar</button>
        <button data-spin="1" aria-label="Girar para a direita">›</button>
      </div>
    </div>
    <div class="study-text">
      <nav class="study-index" aria-label="Grupos de inimigos">${family.map((title,i)=>
        `<button data-family="${i}">${i===1?skillArt('enemy-sentinel'):''}${title}</button>`).join('')}
      </nav>
      <div class="study-list">${fieldBook.map((e,i)=>
        `<button data-page-id="${i}" title="${e.name}" aria-label="${e.name}" style="--paint:${e.color}" ${e.family?'hidden':''}>${e.art}</button>`
      ).join('')}</div>
      <div class="study-info" aria-live="polite" aria-atomic="true">
        <small></small><h3></h3>
        <div class="study-pattern">
          <div class="study-tip">
            <div class="study-move">
              <h4></h4>
              <div class="study-pages" hidden>
                <button data-pattern="-1" aria-label="Golpe anterior">‹</button>
                <b></b>
                <button data-pattern="1" aria-label="Próximo golpe">›</button>
              </div>
            </div>
            <p></p>
          </div>
          <div class="study-grid" hidden></div>
        </div>
      </div>
      <div class="study-actions">
        <button class="primary-button" data-demo>Ver golpe</button>
        <button data-study-intro>Ver entrada</button>
        <button data-study-trial>Treino</button>
      </div>
    </div>
  </section>`;
}

export const folio = number => index(number) + ' / ' + fieldBook.length;
