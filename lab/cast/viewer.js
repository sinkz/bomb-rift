import { HardHat,Bug,HandFist,Crown,Check,Gamepad2,Rotate3d,ScanEye,RotateCcw,ZoomIn,ZoomOut,
  MoveHorizontal,ChevronRight,ChevronLeft,Play,Pause,Columns2,Sparkles,Download,Clapperboard,
  Volume2,VolumeX,Music2,Mic2 } from 'lucide';
import { asset, download } from '../assets.js';
import { OUTFITS } from '../../src/legacy.js';
import { groups, portraits, findItem, labels } from './catalog.js';
import { load } from './figures.js';
import { makeStage } from './stage.js';
import { playback } from './playback.js';

const icons={Helmet:HardHat,Fist:HandFist,Bug,Crown,Check,Gamepad2,Rotate3d,ScanEye,RotateCcw,ZoomIn,ZoomOut,
  MoveHorizontal,ChevronRight,ChevronLeft,Play,Pause,Columns2,Sparkles,Download,Clapperboard,Volume2,VolumeX,Music2,Mic2};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
  icons[name].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>';
const $=id=>document.getElementById(id);
const external=$('archive')?'':'standalone/';
const pressed=(button,value)=>button.setAttribute('aria-pressed',String(value));
const text=(id,v)=>{if ($(id).textContent!==v) $(id).textContent=v;};
const button=(parent,html,title,click)=>{
  const b=document.createElement('button');
  b.innerHTML=html;
  b.title=title;
  b.setAttribute('aria-label',title);
  b.onclick=click;
  $(parent).append(b);
  return b;
};
for (const node of document.querySelectorAll('[data-icon]')) node.outerHTML=icon(node.dataset.icon);

let stage,item,group,actor,gesture,ticket=0,suit=0,dye=OUTFITS[0];
let then=performance.now();
const saved=new Map(), channel=playback(refresh);
const timeString=t=>t.toFixed(2).replace('.',',')+'s';
const message=$('status');
const seek=$('seek');
function readout(){
  const t=channel.time, end=channel.duration;
  seek.value=Math.round(t*1000/end);
  seek.style.setProperty('--progress',seek.value/10+'%');
  const clock=timeString(t)+' / '+timeString(end);
  seek.setAttribute('aria-valuetext',clock);
  text('time',clock);
}
function refresh(){
  const hasSound=!!item.music?.[gesture];
  const hero=item.kind==='hero',mini=item.kind==='minis',boss=item.kind==='cpp';
  const equipped=hero && item.index;
  const enter=gesture==='Entrance';
  $('view').dataset.actor=item.id;
  $('view').dataset.clip=gesture;
  document.documentElement.style.setProperty('--tone',hero&&!equipped?dye.light:item.color);
  text('playing',labels[gesture]);
  text('speed',String(channel.speed).replace('.',',')+'×');
  pressed($('speed'),channel.speed!==1);
  $('play').innerHTML=icon(channel.running?'Pause':'Play');
  $('play').setAttribute('aria-label',channel.running?'Pausar':'Reproduzir');
  $('listen').hidden=!item.music;
  $('watch').hidden=item.kind!=='horde';
  if (item.music) {
    $('listen').innerHTML=icon(channel.enabled?'Volume2':'VolumeX')+
      (channel.enabled?'Som ligado':hasSound?'Ativar som':'Ouvir entrada');
    pressed($('listen'),channel.enabled);
  }
  $('compare').hidden=!boss;
  $('compare').href=external+'MODELOS-3D.html?chefe='+item.id+'&anim='+gesture;
  $('film').href=external+'ENCONTROS.html'+(hero?'#cards/1':item.world?'#'+
    (boss?item.id:groups[3].items[item.index].id)+'/'+(mini?'minichefe':gesture==='Strike'||gesture==='Escape'?'golpe':gesture==='Attack'?'duelo':'solo'):'');
  let link=item.link;
  if(boss && (gesture==='Strike'||gesture==='Escape'))link='golpe-'+(item.index*3+2);
  if(boss && (gesture==='Attack'||gesture==='Death'))link='treino-'+(item.index*3+3);
  if(item.kind==='horde')link='frenesi-'+item.id;
  $('start').href=external+'BOMB-RIFT.html'+(link?'#'+link:'');
  $('start').querySelector('span').textContent=hero?(equipped?'Treinar contra '+item.crest.boss:'Jogar Bomb Rift'):
    mini?'Treinar o Eco':boss?(link.startsWith('golpe')?'Treinar o golpe':link.startsWith('solo')?'Treinar o solo':'Treinar o duelo'):'Treinar Frenesi';
  text('move',enter && item.line?'Apresentação':item.move);
  text('tip',enter && item.line?'“'+item.line+'”':item.tip);
  for (const b of $('moves').children) pressed(b,b.dataset.clip===gesture);
  readout();
  stage.redraw();
}
function wear(){
  if(item.kind==='hero')actor.dress(item.crest.id,dye.id,suit);
  for (const [i,b] of [...$('paints').children].entries()) pressed(b,dye===OUTFITS[i]);
  for (const [i,b] of [...$('sets').children].entries()) pressed(b,suit===i);
  text('paint-name',dye.name);
  refresh();
}
function change(id,at,requested=true){
  gesture=id;
  const file=item.music?.[gesture];
  channel.set(actor.clips[id],file?asset(file):'',at,requested);
  const tail=item.crest&&item.index?'?trofeu='+item.crest.id:'';
  const hash='#'+item.id+'/'+id+tail;
  if (location.hash!==hash && at===undefined) history.replaceState(null,'',hash);
  refresh();
}
function makeStrip(collection) {
  $('list').replaceChildren();
  for (const choice of collection.items) {
    const i=portraits.indexOf(choice);
    const b=button('list','',choice.badge,()=>select(choice));
    b.style.setProperty('--hue',choice.color);
    b.style.setProperty('--pin',(i%7)/6*100+'% '+Math.floor(i/7)/3*100+'%');
  }
}
async function select(choice,clip,at) {
  if ($('rush').open) $('rush').close();
  const current=++ticket;
  $('file').disabled=true;
  message.textContent='Carregando…';
  message.hidden=false;
  try {
    const next=await load(choice);
    if (current!==ticket) return;
    const before=group;
    group=groups.find(g=>g.id===choice.kind);
    item=choice;
    actor=next;
    saved.set(group,item);
    const same=group===before;
    if (!same) makeStrip(group);
    for (const [i,b] of [...$('groups').children].entries()) pressed(b,group===groups[i]);
    for (const [i,b] of [...$('list').children].entries()) pressed(b,item===group.items[i]);
    stage.mount(item,next);
    $('closet').hidden=item.kind!=='hero';
    text('name',item.name);
    $('name').classList.toggle('long',item.name.length>10);
    text('role',item.role);
    text('group-name',item.kind==='hero'?'Troféus':group.name);
    text('current',item.badge);
    if (!same || $('moves').childElementCount!==Object.keys(actor.clips).length) {
      $('moves').replaceChildren();
      for (const id of Object.keys(actor.clips)) {
        const sound=item.music?.[id];
        const prefix=sound?icon(id==='Entrance'||id==='Escape'?'Mic2':'Music2'):'';
        const b=button('moves',prefix+labels[id],labels[id],()=>change(id));
        b.dataset.clip=id;
      }
    }
    const prefer=clip||(same&&gesture);
    const id=actor.clips[prefer]?prefer:item.clip;
    change(id,at,false);
    wear();
    $('file').disabled=false;
    message.hidden=true;
    then=performance.now();
  } catch(error) {
    console.error(error);
    if(current===ticket){
      message.textContent='Falha ao abrir o modelo';
      message.hidden=false;
    }
  }
}

for (const collection of groups) button('groups',icon(collection.icon)+collection.name,collection.name,
  ()=>select(saved.get(collection)??collection.items[0]));
for (const outfit of OUTFITS) {
  const b=button('paints',icon('Check'),outfit.name,()=>{dye=outfit;wear();});
  b.style.setProperty('--dye',outfit.color);
}
for(const [i,name] of ['Estrada','Vento','Bastião'].entries())
  button('sets',name,name,()=>{suit=i;wear();});
const step=dir=>{
  if(group)select(group.items[(item.index+dir+group.items.length)%group.items.length]);
};
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('play').onclick=()=>{if (actor){channel.toggle();refresh();}};
$('speed').onclick=()=>{if(actor){channel.slow();refresh();}};
$('file').onclick=()=>download(actor.bytes,item.id+'.glb');
const fight=$('fight'), rush=$('rush');
let film;
function playFilm() {
  const take=film;
  fight.play().catch(()=>{if(take===film && fight.paused)$('rush-begin').hidden=false;});
}
function watch(direct=false) {
  if(item.kind!=='horde' || rush.open)return;
  if(!$('archive')) {
    location.href=external+'ELENCO-3D.html#'+item.id+'/'+gesture+'?arena=1';
    return;
  }
  film=asset('reels')[item.id];
  text('rush-title',item.name);
  text('rush-world','Frenesi '+String(film.stage).padStart(2,'0')+' · '+film.skill+' · Sem dano');
  $('rush-game').href=$('start').href;
  for(const b of rush.querySelectorAll('[data-at]')) {
    const time=film[b.dataset.at]||0;
    b.title=time.toFixed(1).replace('.',',')+' s';
    b.onclick=()=>{
      fight.currentTime=time;
      playFilm();
    };
  }
  fight.poster=film.poster;
  fight.src=film.src;
  $('rush-begin').hidden=!direct;
  rush.showModal();
  if(direct)$('rush-begin').focus();
  else playFilm();
}
$('watch').onclick=()=>watch();
$('rush-begin').onclick=playFilm;
fight.onplaying=()=>{ $('rush-begin').hidden=true; };
$('close-film').onclick=()=>rush.close();
rush.onclose=()=>{
  fight.pause();
  fight.removeAttribute('poster');
  fight.removeAttribute('src');
  fight.load();
  film=null;
  then=performance.now();
};
$('listen').onclick=()=>{
  if (!channel.enabled && !item.music?.[gesture]) change('Entrance');
  channel.sound();
  refresh();
};
seek.oninput=()=>{if(actor){channel.seek(seek.value/1000);refresh();}};
window.addEventListener('keydown',event=>{
  if(rush.open)return;
  if (!actor || event.ctrlKey || event.altKey || event.metaKey || event.target===seek) return;
  if (event.code==='Space' && !event.target.closest('button,a')) {
    event.preventDefault();
    $('play').click();
  } else if (event.key==='ArrowRight'||event.key==='ArrowLeft') {
    event.preventDefault();
    step(event.key==='ArrowRight'?1:-1);
  } else if (event.key===','||event.key==='.') {
    const offset=event.key===','?-1/60:1/60;
    channel.seek(Math.max(0,Math.min(1,(channel.time+offset)/channel.duration)));
    refresh();
  }
});
function openHash(){
  const [key,query]=location.hash.slice(1).split('?');
  const [id,clip]=key.split('/');
  const q=new URLSearchParams(query||'');
  const selected=findItem(id,q.get('trofeu'));
  const t=q.has('t')?parseFloat(q.get('t')):NaN;
  select(selected,clip,Number.isFinite(t)?t:undefined).then(()=>{
    if(q.get('arena')==='1' && item===selected && $('archive'))watch(true);
  });
}
function loop(now) {
  if (actor && !document.hidden && !rush.open) {
    const dt=Math.max(0,Math.min(.081,(now-then)*.001));
    channel.advance(dt);
    if (channel.running) readout();
    stage.paint(dt,gesture,channel.phase,channel.running);
  }
  then=now;
  requestAnimationFrame(loop);
}
try {
  stage=makeStage($('view'));
  openHash();
  addEventListener('hashchange',openHash);
  requestAnimationFrame(loop);
} catch(error) {
  console.error(error);
  message.textContent='O Camarim precisa de WebGL 2.';
}
