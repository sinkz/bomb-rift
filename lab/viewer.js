import { Volume2, VolumeOff, Info, Maximize, Minimize, Maximize2, Minimize2, X, ChevronDown,
  Download, RotateCw, Orbit, Focus, Hand, ZoomIn, ZoomOut, Pause, Play, StepBack, StepForward, Repeat,
  Footprints, MoveDown, Activity, Flame, ShieldAlert, Wind, Skull, Music2, AudioLines, Zap, LogOut } from 'lucide';
import { cast, takes, duration, modelPath, arenaOnly, hasInstrument, contactTime } from './catalog.js';
import { asset, binary, download } from './assets.js';
import { loadSculpture } from './actors.js';
import { createStudio } from './studio.js';
import { cameraControls } from './controls.js';
import { Transport } from './transport.js';
import { makeFigure } from './three/index.js';
import { exportThree } from './three/export.js';

const $=id=>document.getElementById(id);
const panes=[$('pane-a'),$('pane-b')], stage=$('stage'), seek=$('seek');
const labels={cpp:'C++26',js:'Three.js',old:'Anterior'};
const symbols={
  info:Info,orbit:Orbit,quarter:RotateCw,plus:ZoomIn,minus:ZoomOut,hands:Hand,reset:Focus,close:X,
  back:StepBack,forward:StepForward,down:ChevronDown,loop:Repeat,download:Download
};
function icon(paths){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const props={viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.95',
    'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true};
  for(const [k,v] of Object.entries(props))node.setAttribute(k,v);
  for(const [tag,attributes] of paths){
    const el=document.createElementNS(node.namespaceURI,tag);
    for(const [k,v] of Object.entries(attributes))el.setAttribute(k,v);
    node.append(el);
  }
  return node;
}
function label(el,desc,help=desc){
  el.setAttribute('aria-label',desc);el.dataset.hint=help;
}
function pressed(el,value){el.setAttribute('aria-pressed',value);}
function namedButton(name,container,handler){
  const button=document.createElement('button');
  button.setAttribute('aria-label',name);
  container.append(button);button.onclick=handler;return button;
}
const params=new URLSearchParams(location.search);
let index=cast.find(g=>g.key===params.get('chefe'))?.index??2;
let clip=takes.find(t=>t.id.toLowerCase()===params.get('anim')?.toLowerCase())?.id??'Solo';
const selectKind=(key,fallback)=>Object.hasOwn(labels,params.get(key))?params.get(key):fallback;
const kinds=[selectKind('a','cpp'),selectKind('b','js')];
if(kinds[0]===kinds[1])kinds[1]=kinds[0]==='cpp'?'js':'cpp';

let enlarged=-1,revision=0,dirty=true,ready=false,timer;
const invalidate=()=>{dirty=true;};
function notify(text){
  clearTimeout(timer);
  $('message').textContent=text;
  $('message').hidden=false;
  timer=setTimeout(()=>$('message').hidden=true,1800);
}
const playback=new Transport(()=>{notify('Não foi possível reproduzir a faixa.');updateTransport();});
if(params.has('pausa'))playback.playing=false;
function resize(){
  studio.resize(panes);
  invalidate();
}
function layout(n){
  enlarged=enlarged===n?-1:n;
  stage.classList.toggle('full',enlarged!==-1);
  panes.forEach((el,i)=>{
    el.hidden=enlarged!==-1&&i!==enlarged;
    const b=el.querySelector('.expand');
    b.replaceChildren(icon(enlarged===i?Minimize2:Maximize2));
    label(b,enlarged===i?'Voltar à comparação':'Isolar '+labels[kinds[i]]);
  });
  resize();
}
function onKind(i,kind){
  if(kinds[i]===kind)return;
  if(kinds[1-i]===kind)kinds[1-i]=kinds[i];
  kinds[i]=kind;
  loadPair(false);
}
const chips=cast.map(({key,name},i)=>{
  const b=namedButton(name,$('roster'),()=>choose(i));
  b.dataset.hint=(i+1)+' · '+name;
  b.style.setProperty('--hue','#'+cast[i].color.toString(16).padStart(6,'0'));
  const portrait=new Image();
  portrait.src=asset('lab/portraits/'+key+'.webp');
  portrait.alt='';portrait.draggable=false;
  b.append(portrait);return b;
});
const modes=takes.map(({label,id},i)=>{
  const b=namedButton(label,$('modes'),()=>mode(id));
  b.append(icon([Activity,Footprints,MoveDown,Flame,ShieldAlert,Wind,Skull,Music2,Zap,LogOut][i]),label);
  b.dataset.clip=id;
  return b;
});
const sideControls=panes.map((el,i)=>{
  const tag=i?'B':'A';
  el.append($('side').content.cloneNode(true));
  el.querySelector('.edition b').textContent=tag;
  const select=el.querySelector('select'),expand=el.querySelector('.expand'),
    save=el.querySelector('.download'),status=el.querySelector('.status');
  expand.onclick=()=>layout(i);
  select.setAttribute('aria-label','Versão '+tag);
  select.onchange=()=>onKind(i,select.value);
  save.onclick=async()=>{
    const who=cast[index],key=who.key,kind=kinds[i];
    save.disabled=true;
    try{
      const file=kind==='cpp'?await binary(modelPath(who.index)):await exportThree(who.index);
      download(file,key+(kind==='cpp'?'-cpp26.glb':'-three.glb'));
    }catch(e){console.error(e);notify('Falha ao salvar o modelo.');}
    finally{save.disabled=false;}
  };
  return {select,expand,save,status};
});
for(const el of document.querySelectorAll('[data-symbol]'))el.append(icon(symbols[el.dataset.symbol]));
let studio;
try{
  studio=createStudio($('world'));
}catch(e){
  for(const {status} of sideControls)status.textContent='Ative a aceleração gráfica e abra a página em um navegador com WebGL 2.';
  throw e;
}
const camera=cameraControls(panes,Object.fromEntries(['turn','quarter','closer','further','hands','reset']
  .map(id=>[id,$(id)])),layout,invalidate,notify);
const cache=new Map();
let actors=[null,null];
function actor(i,kind){
  const code=i+kind;
  if(!cache.has(code)){
    const task=kind==='js'?Promise.resolve().then(()=>makeFigure(i)):loadSculpture(i,kind,binary);
    cache.set(code,task.then(result=>Object.assign(result,{index:i,kind})).catch(e=>{cache.delete(code);throw e;}));
  }
  return cache.get(code);
}
function choose(i){
  if(i===index&&ready)return;
  index=i;
  loadPair(true);
}
async function loadPair(restart){
  const ticket=++revision,i=index,boss=cast[i];
  ready=false;
  stage.setAttribute('aria-busy','true');
  const legacy=kinds.includes('old');
  for(const b of modes)if(arenaOnly(b.dataset.clip)){
    b.disabled=legacy;
    b.title=legacy?'Disponível ao comparar C++26 e Three.js':'';
  }
  if(legacy && arenaOnly(clip)){
    mode(clip==='Strike'?'Solo':'Idle',false);
    notify('A versão anterior tem oito animações. Selecione os dois modelos novos para ver Golpe e Fuga.');
  }
  if(restart){
    $('name').textContent=boss.name;$('epithet').textContent=boss.title;
    document.title=boss.name+' · Bomb Rift 3D';
    document.documentElement.style.setProperty('--accent','#'+boss.color.toString(16).padStart(6,'0'));
    chips.forEach((b,j)=>pressed(b,j===i));
    if(playback.index!==-1)$('reset').click();
    mode(clip,false);
  }
  const pair=await Promise.all(kinds.map(async (kind,j)=>{
    const {select,expand,save,status}=sideControls[j];
    panes[j].dataset.kind=kind;
    select.value=kind;
    save.hidden=kind==='old';
    label(save,'Baixar '+boss.name+' · '+labels[kind]+' com animações (.glb)');
    label(expand,enlarged===j?'Voltar à comparação':'Isolar '+labels[kind]);
    status.textContent='';
    const loading=setTimeout(()=>{if(revision===ticket)status.textContent='Preparando '+boss.name+'…';},250);
    try{
      const model=await actor(i,kind);
      if(ticket===revision)status.textContent='';
      return model;
    }catch(e){
      console.error(e);
      if(ticket===revision)status.textContent='Não foi possível abrir '+labels[kind]+'. Troque a versão para tentar de novo.';
      return null;
    }finally{clearTimeout(loading);}
  }));
  if(ticket!==revision)return;
  actors=pair;ready=true;
  stage.setAttribute('aria-busy','false');
  if(restart){
    const time=ticket===1?Number(params.get('tempo')):0;
    playback.seek(Number.isFinite(time)?time:0);
  }
  resize();updateTransport();
}
function mode(id,replay=true){
  const same=clip===id;
  clip=id;
  $('message').hidden=true;
  modes.forEach((button,i)=>pressed(button,takes[i].id===id));
  const solo=id==='Solo',swing=id==='Strike',boss=cast[index];
  const length=duration(id,index);
  $('beats').hidden=!hasInstrument(id);
  $('beats').classList.toggle('contact',swing);
  $('beats').replaceChildren(...markers().map(tick=>{
    const mark=document.createElement('i');
    mark.style.left=tick/64*100+'%';
    return mark;
  }));
  camera.mode(hasInstrument(id));
  if(replay&&same)playback.playing=true;
  playback.load(index,id,length);
  $('song').hidden=!playback.track;
  if(playback.track){
    const song=document.createElement('div'),title=document.createElement('b'),detail=document.createElement('small');
    title.textContent=solo?boss.track:swing?'Impacto':'Despedida';
    detail.textContent=solo?boss.bpm+' BPM':swing?'1,00 s · Shift + →':'Voz em português';
    song.append(title,detail);
    $('song').replaceChildren(icon(AudioLines),song);
  }
  $('end').textContent=clock(playback.length);
  updateTransport();
}
function clock(time){
  const n=Math.floor(time*100+1e-5);
  return '0:'+String(Math.floor(n/100)).padStart(2,'0')+'.'+String(n%100).padStart(2,'0');
}
let previousPlay,previousSound;
function updateTransport(){
  if(previousPlay!==playback.playing){
    previousPlay=playback.playing;
    $('play').replaceChildren(icon(previousPlay?Pause:Play));
    const action=previousPlay?'Pausar':'Reproduzir';label($('play'),action,action+' · Espaço');
  }
  const sound=playback.sound&&!!playback.track;
  const labelKey=sound?'Silenciar':clip==='Strike'?'Ouvir golpe':clip==='Escape'?'Ouvir voz':'Ouvir solo';
  if(previousSound!==labelKey){
    previousSound=labelKey;
    const text=document.createElement('span');text.textContent=labelKey;
    $('sound').replaceChildren(icon(sound?Volume2:VolumeOff),text);
    pressed($('sound'),sound);label($('sound'),text.textContent,text.textContent+' · M');
  }
  pressed($('loop'),playback.loop);
  invalidate();
}
function step(n){playback.seek(playback.position+n/60,false);updateTransport();}
function markers(){
  if(clip==='Strike')return [64*contactTime/duration(clip,index)];
  return clip==='Solo'?cast[index].notes:[];
}
function stepNote(direction){
  const notes=markers();
  const tick=playback.u*64;
  const dest=direction>0?
    notes.find(n=>n>tick+.001)??(playback.loop?0:64):
    notes.findLast(n=>n<tick-.001)??(playback.loop?notes.at(-1):0);
  playback.seek(playback.length*dest/64,false);
  updateTransport();
}
$('previous').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('play').onclick=()=>{playback.edit({playing:!playback.playing});updateTransport();};
$('speed').onchange=e=>{playback.edit({speed:+e.target.value});updateTransport();};
$('loop').onclick=()=>{playback.edit({loop:!playback.loop});updateTransport();};
$('sound').onclick=()=>{
  if(!playback.track){mode('Solo');playback.setSound(true);}
  else playback.setSound(!playback.sound);
  if(playback.sound&&!playback.playing)playback.edit({playing:true});
  updateTransport();
};
let scrubbing=false,resume=false,snap=false;
seek.onpointerdown=e=>{
  snap=e.shiftKey&&hasInstrument(clip);
  scrubbing=true;resume=playback.playing;
  playback.edit({playing:false});updateTransport();
};
function finish(){
  if(!scrubbing)return;
  scrubbing=false;
  snap=false;
  if(resume)playback.edit({playing:true});
  updateTransport();
}
window.addEventListener('pointerup',finish);
window.addEventListener('pointercancel',finish);
seek.oninput=()=>{
  const v=Number(seek.value);
  const closest=(a,b)=>Math.abs(b/64-v)<Math.abs(a/64-v)?b:a;
  const u=snap&&hasInstrument(clip)?markers().reduce(closest)/64:v;
  playback.seek(u*playback.length,false);updateTransport();
};
const dialog=$('manual');
$('help').onclick=()=>dialog.showModal();
dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
};
function screenIcon(){
  const full=Boolean(document.fullscreenElement);
  $('fullscreen').hidden=!document.fullscreenEnabled;
  $('fullscreen').replaceChildren(icon(full?Minimize:Maximize));
  label($('fullscreen'),full?'Sair da tela cheia':'Tela cheia',full?'Sair da tela cheia · F':'Tela cheia · F');
}
document.addEventListener('fullscreenchange',screenIcon);
$('fullscreen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notify('Tela cheia indisponível nesta janela.');}
};
const tip=$('tip');
let hintTimer;
function hide(){clearTimeout(hintTimer);tip.hidden=true;}
document.addEventListener('pointerover',e=>{
  const el=e.target.closest('[data-hint]');
  if(!el||e.pointerType==='touch'||el.disabled||el.contains(e.relatedTarget))return;
  hide();
  hintTimer=setTimeout(()=>{
    const r=el.getBoundingClientRect();
    tip.textContent=el.dataset.hint;tip.hidden=false;
    tip.style.left=Math.max(6,Math.min(r.left+(r.width-tip.offsetWidth)/2,innerWidth-tip.offsetWidth-6))+'px';
    tip.style.top=(r.bottom+44<innerHeight?r.bottom+7:r.top-tip.offsetHeight-7)+'px';
  },370);
});
document.addEventListener('pointerout',e=>{
  const el=e.target.closest('[data-hint]');
  if(el&&!el.contains(e.relatedTarget))hide();
});
document.addEventListener('pointerdown',hide);
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||dialog.open)return;
  if(e.key==='Escape'&&enlarged!==-1){layout(enlarged);return;}
  if(e.target.matches('select')&&[' ','Enter','ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(e.key))return;
  const key=e.key.toLowerCase();
  if(hasInstrument(clip)&&e.shiftKey&&(key==='arrowleft'||key==='arrowright')){
    e.preventDefault();stepNote(key==='arrowleft'?-1:1);return;
  }
  const id={' ':'play',arrowleft:'previous',arrowright:'next',g:'turn',m:'sound',h:'hands',r:'quarter',
    f:'fullscreen',l:'loop','0':'reset','?':'help','+':'closer','=':'closer','-':'further'}[key];
  if(id){e.preventDefault();$(id).click();}
  else if(/^[1-6]$/.test(key))choose(Number(key)-1);
});
new ResizeObserver(resize).observe(stage);
screenIcon();layout(-1);
loadPair(true);

let lastTime=performance.now();
function render(now){
  requestAnimationFrame(render);
  const dt=Math.max(0,Math.min(.125,(now-lastTime)/1000));
  lastTime=now;
  if(!ready||document.hidden||(!dirty&&!playback.playing&&!camera.state.spin))return;
  dirty=false;
  const running=playback.playing;
  playback.update();
  if(running!==playback.playing)updateTransport();
  camera.advance(dt);
  seek.value=playback.u;
  seek.style.setProperty('--fill',playback.u*100+'%');
  const stamp=clock(playback.position);
  if(stamp!==$('time').textContent){
    $('time').textContent=stamp;
    seek.setAttribute('aria-valuetext',stamp+' de '+clock(playback.length));
  }
  studio.render(actors,clip,playback.u,camera.state);
}
requestAnimationFrame(render);
