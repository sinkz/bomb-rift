import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-900-italic.css';
import '@fontsource/oxanium/latin-700.css';
import * as T from 'three';
import {asset,binary} from '../../lab/assets.js';
import {loadSculpture} from '../../lab/actors.js';
import {cast,duration} from '../../lab/catalog.js';
import {studio,fitFigure} from '../../lab/showroom.js';
import {Transport} from '../../lab/transport.js';
import hull from '../../lab/frames/cpp.json';
import {INSTRUMENTS,loadInstrument,recital} from '../../src/story/instruments.js';
import {Reliquary} from '../../src/story/props.js';
import {arenaFinish} from '../../src/encounter-art.js';
import {icon,control} from '../cinema/icons.js';
import './stage.css';

const head=[
  ['Sinos de bronze','Dois badalos de cristal oscilam dentro dos sinos.'],
  ['Guitarra','Seis cordas, 18 trastes e dois amplificadores que pulsam com o riff.'],
  ['Harpa espectral','Quinze cordas. As luzes seguem as notas tocadas por Nyxara.'],
  ['Tambores de seiva','As duas peles vibram em alternância, cercadas de folhas e cristais.'],
  ['Toca-discos','Os discos giram em sentidos opostos nas laterais do mixer.'],
  ['Órgão de gelo','Oito tubos ressoam sobre dois teclados com seis teclas móveis.']
];
const $=s=>document.querySelector(s);
const root=$('main');
root.innerHTML=`
  <header>
    <img class="logo" alt="Bomb Rift" src="${new URL('../../src/assets/overdrive/title.webp',import.meta.url)}">
    <nav aria-label="Guardiões">${cast.map(({key,name,index})=>`<button data-cast="${index}" aria-label="${name}" title="${name} · ${index+1}"><img src="${asset('lab/portraits/'+key+'.webp')}" alt=""><span>${name}</span></button>`).join('')}</nav>
    <button id="before" hidden aria-pressed="false">${icon('RotateCcw')}<span>Ver antes</span></button>
  </header>
  <div id="duo">
    <section class="boss"><div class="label"><small>Na arena</small><h1></h1></div>
      <div class="viewport"><canvas></canvas><img id="prior" alt="Instrumento da versão anterior da cena" hidden></div>
    </section>
    <section class="solo"><div class="label"><small>Na cena</small><h2></h2></div>
      <div class="viewport"></div>
    </section>
    <div id="status" role="status">Afinando os instrumentos…</div>
  </div>
  <aside>
    <span id="hint">${icon('Hand')} Arraste para girar</span><p></p>
    <div class="zoom"><button aria-label="Afastar" title="Afastar" data-op="out">−</button>
    ${control('reset','RotateCcw','Restaurar vista')}<button aria-label="Aproximar" title="Aproximar" data-op="in">+</button></div>
  </aside>
  <footer>
    <div class="track">${icon('AudioLines')}<div><small></small><strong></strong></div></div>
    <div class="player">${control('prev','SkipBack','Guardião anterior')}${control('play','Pause','Pausar')}${control('next','SkipForward','Próximo guardião')}</div>
    <input type="range" min="0" max="1000" step="1" value="0" aria-label="Posição no solo">
    <output></output>
    <button data-op="music" aria-pressed="false"></button>
  </footer>`;
const panes=[...document.querySelectorAll('.viewport')];
const status=$('#status'),seek=$('input'),before=$('#before');
const cache=new Map(),transport=new Transport(()=>{update();message('O áudio está indisponível.');});
const room=studio(),prop=new Reliquary({});
const start=key=>cast.find(c=>c.key===key)?.index??1;
let renderer,hero,index=-1,revision=0,dirty=true,yaw=0,zoom=1,prior=false;
const clock=t=>String(Math.floor(t/60))+':'+String(Math.floor(t%60)).padStart(2,'0');
const ratio=()=>Math.min(2,Math.max(devicePixelRatio,1.35));
function message(text='') {status.hidden=!text;status.textContent=text;}
function update() {
  const playing=transport.playing,play=$('[data-op=play]'),music=$('[data-op=music]');
  play.setAttribute('aria-label',play.title=playing?'Pausar':'Tocar');
  play.innerHTML=icon(playing?'Pause':'Play');
  music.setAttribute('aria-pressed',transport.sound);
  music.setAttribute('aria-label',music.title=transport.sound?'Silenciar':'Ouvir solo');
  music.innerHTML=icon(transport.sound?'Volume2':'VolumeX')+'<span>'+music.title+'</span>';
  before.setAttribute('aria-pressed',prior);
  const action=prior?'Ver chefe':'Ver antes';
  before.setAttribute('aria-label',before.title=action);
  before.querySelector('span').textContent=action;
  $('.boss small').textContent=prior?'Cena anterior':'Na arena';
  $('#prior').hidden=!prior;
  $('canvas').hidden=prior;
  dirty=true;
}
function resize() {
  if (!renderer) return;
  const w=panes[0].clientWidth,h=panes[0].clientHeight;
  room.viewport={w,h,marginTop:h*.04,marginBottom:h*.135};
  renderer.setPixelRatio(ratio());
  renderer.setSize(w,h,false);
  prop.density=ratio();
  prop.size=0;
  dirty=true;
}

async function select(n) {
  const current=++revision;
  index=(n+cast.length)%cast.length;
  const {key,name,color,world,track,bpm}=cast[index],id=INSTRUMENTS[index];
  hero=null;
  transport.track=null;
  transport.silence();
  message('Afinando os instrumentos…');
  root.style.setProperty('--accent','#'+color.toString(16).padStart(6,'0'));
  root.style.setProperty('--art','url("'+asset('src/assets/song/'+world+'.webp')+'")');
  $('h1').textContent=name;
  $('h2').textContent=head[index][0];
  $('aside p').textContent=head[index][1];
  $('.track strong').textContent=track;
  $('.track small').textContent='Solo · '+bpm+' BPM';
  const image=asset('before/'+key);
  before.hidden=!image;
  if (image) $('#prior').src=image;
  document.querySelectorAll('[data-cast]').forEach((el,i)=>el.setAttribute('aria-pressed',i===index));
  update();
  try {
    if (!cache.has(key)) cache.set(key,Promise.all([loadSculpture(index,'cpp',binary),loadInstrument(id)]).then(([actor,data])=>{
      actor.root.traverse(o=>{
        if (o.isMesh) { o.castShadow=true;arenaFinish(o.material,null,color); }
      });
      return [actor,recital(id,data)];
    }));
    const [actor,item]=await cache.get(key);
    if (revision!==current) return;
    if (room.actor) room.scene.remove(room.actor.root);
    hero=room.actor=actor;
    room.scene.add(actor.root);
    for(const el of [room.plate,room.dust]) el.material.uniforms.ink.value.setHex(color);
    if (prop.item) prop.scene.remove(prop.item.root);
    prop.id=id;
    prop.put(item);
    yaw=0;zoom=1;
    resize();
    transport.load(index,'Solo',duration('Solo',index));
    if (!transport.playing) transport.seek(transport.length*.146,false);
    message();
    render();
    root.dataset.ready=key;
  }catch(e){
    cache.delete(key);
    if (revision===current) message('Não foi possível abrir o modelo de '+name+'.');
    console.error(e);
  }
}
function render() {
  if (!hero || document.hidden) return;
  const {u}=transport,beat=16*u;
  seek.value=String(Math.round(u*1000));
  seek.style.setProperty('--pos',(100*u)+'%');
  $('output').textContent=clock(transport.position)+' / '+clock(transport.length);
  const pose=prop.item.view;
  if (!prior) {
    hero.sample('Solo',u);
    hero.root.updateMatrixWorld(true);
    room.plate.material.uniforms.beat.value=beat;
    room.plate.material.uniforms.hit.value=(1-beat%1)**3;
    room.dust.material.uniforms.phase.value=u;
    room.dust.material.uniforms.px.value=ratio();
    fitFigure(hero,room,{yaw:-yaw-.14,pitch:[.26,.21,.18,.35,.42,.31][index],hand:-1,dx:0,dy:0,zoom:zoom*1.065},hull[cast[index].key].Solo);
    renderer.render(room.scene,room.camera);
  }
  if (prop.begin(0,true)) {
    prop.present(beat,pose.yaw+yaw);
    prop.item.root.scale.multiplyScalar(zoom);
    prop.render.render(prop.scene,prop.camera);
  }
  dirty=false;
}
function tick() {
  transport.update();
  if(dirty || transport.active) render();
  requestAnimationFrame(tick);
}

function choose(n) {
  const dest=cast[(n+cast.length)%cast.length];
  if(dest.index!==index) location.hash=dest.key;
}
function rescale(n) {zoom=T.MathUtils.clamp(zoom*n,.7,2.8);dirty=true;}
function command(op) {
  if(op==='prev')return choose(index-1);
  if(op==='next')return choose(index+1);
  if(op==='in')return rescale(1.16);
  if(op==='out')return rescale(1/1.16);
  if(op==='reset'){yaw=0;zoom=1;}
  if(op==='play') transport.edit({playing:!transport.playing});
  if(op==='music'){
    try {
      transport.setSound(!transport.sound);
      if(transport.sound && !transport.playing)transport.edit({playing:true});
    }catch{message('O áudio está indisponível.');}
  }
  update();
}
root.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button===before){prior=!prior;update();}
  else if(button.dataset.cast!=null)choose(+button.dataset.cast);
  else command(button.dataset.op);
});
seek.oninput=()=>{transport.seek(transport.length*seek.value/1000);dirty=true;};
for(const el of panes){
  let x;
  el.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return;
    el.setPointerCapture(e.pointerId);
    x=e.clientX;
  };
  el.onpointermove=e=>{
    if(!el.hasPointerCapture(e.pointerId))return;
    yaw+=(e.clientX-x)*Math.PI*2/el.clientWidth;
    x=e.clientX;
    dirty=true;
  };
  el.ondblclick=()=>command('reset');
  el.onwheel=e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    rescale(Math.exp(-e.deltaY*.001));
  };
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target===seek && e.code.startsWith('Arrow'))return;
  if(e.code==='Space'&&e.target.closest('button'))return;
  if(/^[1-6]$/.test(e.key))return choose(Number(e.key)-1);
  const op=({Space:'play',KeyP:'play',KeyM:'music',KeyR:'reset',ArrowLeft:'prev',ArrowRight:'next',Minus:'out',Equal:'in'})[e.code];
  if(op){e.preventDefault();if(!e.repeat)command(op);}
});
window.addEventListener('resize',resize);
window.addEventListener('hashchange',()=>select(start(location.hash.slice(1))));
try{
  renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  prop.createModel();
  prop.host=panes[1];
  prop.host.append(prop.render.domElement);
  select(start(location.hash.slice(1)));
  requestAnimationFrame(tick);
}catch{message('Abra o comparador em um navegador com WebGL 2.');}
