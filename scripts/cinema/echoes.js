import * as THREE from 'three';
import source from '../../src/assets/cast/spark.glb?url';
import { CampModel } from '../../src/camp-model.js';
import { makeSpark } from '../../src/arena-actors.js';
import { loadSpark } from '../../src/spark-model.js';
import { campMemories } from '../../src/story/camp.js';
import { echoLine } from '../../src/story/echo-routine.js';
import { echoAt } from '../../src/story/echo-history.js';
import { WORLDS } from '../../src/story/script.js';
import { local as L } from '../../src/story/assets.js';
import { icon } from './icons.js';
import { title } from './program.js';

// Use example runs, never a player's record. Each visitor follows the real
// game's path, dresses for the original run and reacts to a tap.
const recent = [
  {stage:2, cause:'bomba', outfit:'ember'},
  {stage:4, cause:'chao', outfit:'rose'},
  {stage:6, cause:'solo', outfit:'royal'},
  {stage:9, cause:'boss', outfit:'jade'},
];
const echoes = {total:recent.length, recent};
const memory = {complete:false, restored:false, state:{echoes, seals:WORLDS.slice(0,4)}};
const hint = () => L('Toque num eco para ler a lembrança dele.', 'Tap an echo to read its memory.');

export function refugeView() {
  return `<section class="refuge" aria-labelledby="echo-heading">
    <div id="hub">
      <div class="haven-scene">
        <div class="firelight"></div><div class="gate-glow"></div>
        ${campMemories(memory)}
        <div id="hero"><div class="hero-shadow"></div><div id="hero-sprite"></div></div>
        <span id="water"></span><span class="haven-portrait" hidden></span>
      </div>
      <div class="greeting" aria-live="polite">${icon('Hand')}<span>${hint()}</span></div>
    </div>
    <div class="echo-story">
      <div class="explanation">
        <p class="overline">${icon('Ghost')} ${L('Refúgio interativo · Exemplo','Interactive Refuge · Demo')}</p>
        <h1 id="echo-heading">${L('Quem são os','Who are the')} <em>${L('ecos?', 'echoes?')}</em></h1>
        <p>${L('Cada vulto é um Faísca de uma tentativa passada. Quando a Fenda faz o tempo voltar, Faísca acorda junto à fogueira e esquece como caiu. O Refúgio se lembra por ele.', 'Every shade is a Spark from a past attempt. When the Rift turns back time, Spark wakes by the fire and forgets how he fell. The Refuge remembers for him.')}</p>
      </div>
      <div class="echo-links">
        <button class="action gold" data-op="lore">${icon('BookOpen')} ${L('Por que a Fenda se abriu?', 'Why did the Rift open?')}</button>
        <button class="action outline" data-watch="abyss">${icon('Play')} ${L('Ver a memória de Nyxara','Watch Nyxara’s memory')}</button>
        <small>${L('A explicação revela segredos da história.', 'The explanation contains story spoilers.')}</small>
      </div>
    </div>
  </section>`;
}
export function explanation() {
  const parts = [
    ['storm', L('A sétima nota','The seventh note'),
      L('Seis notas mantinham o mundo inteiro. Na ponte, Lume pediu tempo para salvar quem ainda atravessava. Com medo do silêncio, Faísca tocou a parte dela também. A nota a mais rasgou o mundo. Essa é a Fenda, o Rift do título.',
        'Six notes held the world together. On the bridge, Lume needed time to help people across. Afraid of the silence, Spark played her part too. The extra note tore the world apart. That tear is the Rift.')],
    ['crossing', L('A primeira volta','The first turn'),
      L('Faísca Zero, o primeiro de todos, construiu o Refúgio para tentar salvar a irmã de novo. Ele se lembra de cada volta. O Faísca que você controla volta à fogueira sem essas lembranças.',
        'Spark Zero, the first Spark, built the Refuge so he could try again to save his sister. He remembers every turn. The Spark you play returns to the fire without those memories.')],
    ['abyss', L('O que sobra de cada queda','What each fall leaves behind'),
      L('Um pedaço de cada tentativa fica no Refúgio. Repare no cachecol de cada eco. Ele ainda tem a cor que você usava quando caiu. Os rivais também se lembram, e Nyxara já perdeu a conta das tentativas. A figura de cachecol dourado é Lume, a irmã de Faísca.',
        'Time turns back, yet a piece of each attempt stays in the Refuge. That’s why the shades still wear the colors of that run, why rivals recognize you, and why Nyxara has lost count of your attempts. The figure with the golden scarf is Lume, Spark’s sister.')],
  ];
  return `<div class="lore">${parts.map(([id,head,copy])=>`
    <article><h3>${head}</h3><p>${copy}</p><button data-watch="${id}">${icon('Play')} ${title(id)}</button></article>`).join('')}</div>`;
}

const ring = new THREE.TorusGeometry(1,.035,6,48);
function base(parent, type, material, x, y, z, sx, sy, sz) {
  const part = new THREE.Mesh(ring,material);
  part.position.set(x,y,z);
  part.scale.set(sx,sy,sz);
  parent.add(part);
  return part;
}
const paint = (color,emissive,emissiveIntensity) => new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity});
async function makeCamp() {
  const asset = await loadSpark(source);
  return new CampModel({heroReady:Promise.resolve(), quality:true, makePlayer:()=>makeSpark(base,paint,asset)});
}

export class Refuge {
  time = 0;
  async mount() {
    const hub = this.hub = document.getElementById('hub');
    this.host = hub.querySelector('#hero-sprite');
    this.ready = false;
    this.resetAt = 0;
    try {
      const camp = await (this.loading ??= makeCamp());
      if (!hub.isConnected) return;
      this.camp = camp;
      camp.dress({outfit:'ember',crest:'classic',loadout:{}},hub.querySelector('.haven-portrait'),memory);
      this.ready = true;
    } catch {
      if (hub.isConnected) this.flat();
    }
  }
  flat() {
    this.ready = false;
    this.hub.classList.add('flat');
    this.hub.querySelector('.camp-spirits').innerHTML = recent.map((_,i) => `
      <button class="wisp" data-echo="${i}" aria-label="${echoLine(echoAt(echoes,i+1)).label}">${icon('Ghost')}</button>`).join('');
  }
  touch(button, sound) {
    const index = Number(button.dataset.echo);
    const entry = this.ready ? this.camp.echoes.greet(index) : echoLine(echoAt(echoes,index+1));
    if (!entry) return;
    sound.play('campEcho',Number(button.dataset.echoLane ?? index));
    this.hub.querySelector('.greeting').innerHTML =
      `${icon('AudioLines')}<span><b>${entry.label}</b> “${entry.phrase}”</span>`;
    this.resetAt = this.time + 5;
  }
  tick(dt) {
    if (!this.host?.isConnected) return;
    this.time += dt;
    if (this.resetAt && this.time > this.resetAt) {
      this.hub.querySelector('.greeting').innerHTML = `${icon('Hand')}<span>${hint()}</span>`;
      this.resetAt = 0;
    }
    if (!this.ready) return;
    const reduced = document.body.classList.contains('reduced-motion');
    const time = this.time, wave = time%12;
    this.camp.draw(this.host, {dt, time, x:48, y:64, reduced, pose:!reduced && wave<2.8?'welcome':'idle',
      age:wave, duration:2.8, walking:false, yaw:-.23, glance:Math.sin(time)*.12});
    if (this.camp.failed) this.flat();
  }
}
