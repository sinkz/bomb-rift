import { makeStage } from './viewer.js';

const $=id=>document.getElementById(id);
const media=JSON.parse($('captures').textContent);
const {worlds,outfits,gifs}=JSON.parse($('cast').textContent);
const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const number=n=>String(n).padStart(2,'0');
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
const film=$('lightbox'),voice=$('voice'),song=$('song');
const root=document.documentElement;
const requested=new URLSearchParams(location.search).get('chefe');
const initial=worlds.findIndex(w=>w.key===requested);
let playingMotion=!motionQuery.matches,viewer,choice=initial<0?1:initial,home=choice,episode=2,swap=0,dye=0,side=0;
const sources=new Map();

function url(id) {
  if(sources.has(id))return sources.get(id);
  const item=media[id];
  if(!item) throw Error('Captura ausente '+id);
  const comma=item.indexOf(',');
  const mime=item.slice(5,item.indexOf(';'));
  const bytes=decode(item.slice(comma+1));
  const link=URL.createObjectURL(new Blob([bytes],{type:mime}));
  sources.set(id,link);
  delete media[id];
  return link;
}
function decode(bin){
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(bin);
  const raw=atob(bin),bytes=new Uint8Array(raw.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
}

let noticeTimer;
function notice(message){
  $('status').textContent=message;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('status').textContent='',3700);
}
function requestPlay(track){
  return track.play().catch(err=>{
    if(err.name!=='AbortError') notice('O navegador não conseguiu tocar a mídia. Use o botão de download.');
  });
}
function toggle(track){
  if(!track.paused){track.pause();return;}
  if(track.ended) track.currentTime=0;
  requestPlay(track);
}
function group(id,labels,action,html=false){
  const box=$(id);
  box.replaceChildren();
  labels.forEach((label,k)=>{
    const button=document.createElement('button');
    if(html)button.innerHTML=label;else button.textContent=label;
    button.onclick=()=>action(k);
    box.append(button);
  });
}
function active(id,k){
  for(const [i,b] of Array.from($(id).children).entries()) b.setAttribute('aria-pressed',i===k?'true':'false');
}
function imageButton(id,title,note,caption='',classes=''){
  const b=document.createElement('button');
  b.className='image-button '+classes;
  const img=new Image();
  img.alt=title;
  img.src=url(id);
  b.append(img);
  if(caption){
    const label=document.createElement('span');
    label.className='picture-label';
    label.textContent=caption;
    b.append(label);
  }
  b.onclick=()=>open(id,title,note);
  return b;
}
function stopClip(){
  const v=$('screen').querySelector('video');
  if(v){v.pause();v.removeAttribute('src');v.load();}
  $('screen').replaceChildren();
  $('points').replaceChildren();
  $('moments').hidden=true;
}
// Source captures are 30 fps. The regular performances begin on frame 15
// and follow the same four-bar score as the rig. The counter has its own take.
function replayPoints(clip,id,note){
  const counter=id==='rebound';
  const measure=240/worlds[counter?1:Number(id.slice(5))/3-1].bpm;
  const cues=counter?[
    ['Esquiva 1',56/30,'A primeira esquiva atravessa o anel interno. O losango acende e a esquiva fica pronta de novo.'],
    ['Bomba',87/30,'Antes de fugir do segundo anel, Faísca deixa a bomba ao lado de Vulkar. O pavio continua aceso durante a esquiva.'],
    ['Esquiva 2',105/30,'Os dois losangos acenderam. Na próxima batida o som volta para o chefe e as duas ondas de mira são canceladas.'],
    ['Bônus',148/30,'A bomba explode durante o atordoamento. Com o bônus de 50%, o dano sobe de 5 para 8. Vulkar cai de 38 para 30 de vida.'],
  ]:[
    ['Onda 1',.5+measure-.3,'O primeiro pulso parte do guardião. Observe a marca vermelha e as barreiras que vão se romper.'],
    ['Onda 2',.5+measure*2-.3,'A segunda onda passa mais longe do chefe. As casas livres entre as marcas continuam seguras para este golpe.'],
    ['Mira 1',.5+measure*2+.32,'Agora o som mira a casa de Faísca. Assim que vir o desenho, saia dele. A marca fica no mesmo lugar.'],
    ['Mira 2',.5+measure*3+.32,'A última onda escolhe um novo alvo. Afaste-se da marca e prepare a volta durante os dois segundos de recuperação.'],
  ];
  $('moments').hidden=false;
  group('points',cues.map(([label])=>label),i=>{
    clip.pause();
    clip.currentTime=cues[i][1];
    active('points',i);
    $('footnote').textContent=cues[i][2];
  });
  clip.addEventListener('play',()=>{
    active('points',-1);
    $('footnote').textContent=note;
  });
}
function open(id,title,note='',poster=''){
  song.pause();voice.pause();
  stopClip();
  const video=id==='rebound'||id.startsWith('fight');
  const gif=gifs.includes(id);
  const link=$('rehearse');
  link.hidden=!video;
  $('sibling').hidden=!video || location.protocol!=='file:';
  if(video){
    const stage=id==='rebound'?6:Number(id.slice(5));
    link.href='./BOMB-RIFT.html#solo-'+stage;
    link.innerHTML=icon('battle')+'Treinar fase '+number(stage)+' ↗';
  }
  const element=document.createElement(video?'video':'img');
  element.src=url(id);
  if(video) {
    element.controls=true;
    element.playsInline=true;
    if(poster)element.poster=url(poster);
    replayPoints(element,id,note);
  } else element.alt=title;
  $('screen').append(element);
  $('dialog-title').textContent=title;
  $('footnote').textContent=note;
  $('export').href=url(id);
  $('export').download='Bomb-Rift-'+id+(video?'.mp4':gif?'.gif':'.webp');
  film.showModal();
  $('dismiss').focus();
  if(video)requestPlay(element);
}
$('dismiss').onclick=()=>film.close();
$('rehearse').onclick=()=>$('screen').querySelector('video')?.pause();
film.onclick=e=>{if(e.target===film)film.close();};
film.onclose=()=>{ stopClip(); viewer?.redraw(); };
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) {
    voice.pause();song.pause();$('screen').querySelector('video')?.pause();
  }
});
for(const node of document.querySelectorAll('[data-pic]'))node.src=url(node.dataset.pic);
for(const key of ['sky','rift']) root.style.setProperty('--'+key,'url("'+url(key)+'")');
$('terms').textContent=JSON.parse($('licenses').textContent).join('\n\n');
const fontLabel=['Sinos de ferro','Riff vulcânico','Harpa abissal','Tambores de seiva','Curto estéreo','Órgão glacial'];
const blurbs=[
  'Mórthos alterna os sinos de bronze no pulso de uma marcha industrial. As ondas desenham quadrados e fecham a luta em cruz.',
  'Vulkar empunha uma guitarra em V. O riff de eletrorock faz as caixas pulsarem, rompe barreiras e manda duas ondas atrás de Faísca.',
  'Nyxara dedilha a harpa sobre um baixo eletrônico. Os losangos se abrem em diagonais e a última onda vira uma cruz.',
  'Briarok bate nos tambores com as patas dianteiras. A batida abre dois anéis e transforma a posição de Faísca no centro da próxima onda.',
  'Fulgra gira os discos e corta o ritmo com efeitos de scratch. As marcas alternam casas antes de cruzar a sua coluna e a sua fileira.',
  'Nivor ergue um órgão de gelo. Os tubos sobem ao som das guitarras e as ondas saltam das pontas da estrela para as diagonais de Faísca.',
];
const lights=['#e1a4ff','#ff8451','#60f3e3','#b3ed74','#72c9ff','#92d3ff'];
const dark=['#7338ae','#c33621','#087e97','#327c55','#345dd8','#4367c5'];
const graph=$('wave');
let ctx,progressFrame=0,waveRequest=0;

function renderWave(levels){
  const track=levels.map((level,i)=>{
    const h=3+level*28;
    return `M${2+i*4} ${17-h/2}v${h}`;
  }).join('');
  graph.innerHTML=`<defs><path id="bars" d="${track}"/><clipPath id="played"><rect width="0" height="35" id="area"/></clipPath></defs>
    <g fill="none" stroke-width="2.2"><use href="#bars" stroke="#687795"/><use href="#bars" stroke="#ffcf61" clip-path="url(#played)"/></g>`;
}
async function waveform(world) {
  const ticket=++waveRequest;
  renderWave(Array.from({length:100},(_,i)=>world.hits[Math.floor(i/25)%2][Math.floor(i*.64)%16]==='x'?.75:.21));
  try {
    ctx??=new OfflineAudioContext(1,1,44100);
    const data=decode(world.music.split(',')[1]);
    const buffer=await ctx.decodeAudioData(data.buffer);
    if(ticket!==waveRequest)return;
    const samples=buffer.getChannelData(0),n=Math.floor(samples.length/100);
    const levels=Array.from({length:100},(_,i)=>{
      let sum=0;
      for(let j=i*n;j<(i+1)*n;j+=3)sum+=samples[j]**2;
      return Math.sqrt(3*sum/n);
    });
    const max=Math.max(...levels);
    renderWave(levels.map(v=>(v/max)**1.72));
    playback();
  } catch { /* The rhythm strip remains available without a decoder. */ }
}
function playback(){
  const duration=song.duration||0;
  const fraction=duration?song.currentTime/duration:0;
  $('time').value=Math.round(fraction*1000);
  $('area')?.setAttribute('width',String(Math.max(1,400*fraction)));
  const pos=Math.floor(song.currentTime),total=Math.round(duration);
  $('position').textContent=`0:${number(pos)} / 0:${number(total)}`;
  $('time').setAttribute('aria-valuetext',`${pos} de ${total} segundos`);
  if(playingMotion && duration && !song.paused) {
    const beats=song.currentTime*worlds[choice].bpm/60;
    $('palco').style.setProperty('--pulse',((1-beats%1)**2).toFixed(3));
  } else $('palco').style.setProperty('--pulse','0');
  cancelAnimationFrame(progressFrame);
  if(!song.paused)progressFrame=requestAnimationFrame(playback);
}
function playerLabels(){
  $('listen').innerHTML=icon(song.paused?'play':'pause')+(song.paused?(song.ended?'Tocar de novo':song.currentTime?'Continuar':'Ouvir solo'):'Pausar solo');
  $('voice-button').innerHTML=icon(voice.paused?'sound':'pause')+(voice.paused?'Ouvir fala':'Pausar');
}
for(const event of ['play','pause','ended','loadedmetadata']){
  song.addEventListener(event,()=>{playerLabels();playback();});
  voice.addEventListener(event,playerLabels);
}
$('time').oninput=()=>{
  if(song.duration)song.currentTime=Number($('time').value)*song.duration/1000;
  playback();viewer?.redraw();
};
$('listen').onclick=()=>{voice.pause();toggle(song);};
$('voice-button').onclick=()=>{song.pause();toggle(voice);};
$('fight').onclick=()=>{
  const w=worlds[choice];
  open('fight'+w.n,`${w.boss}  /  Fase ${number(w.n)}`,
    'Gravação do duelo no treino. Observe as quatro divisões no relógio do golpe e a casa marcada quando começa a terceira onda.','film'+w.n);
};
$('return').onclick=()=>open('rebound','Vulkar  /  O som de volta',
  'Faísca planta uma bomba entre duas esquivas perfeitas e devolve o som. O bônus leva o dano de 5 para 8, sem perder vida.','return');

function show(k){
  choice=k;
  const w=worlds[k],resume=!song.paused && !song.ended;
  song.pause();voice.pause();
  song.src=w.music;
  $('song-file').href=w.music;
  $('song-file').download='Bomb-Rift-'+w.key+'.mp3';
  $('pose').src=url('pose'+k);
  $('pose').alt=w.boss+' com '+w.instrument.toLowerCase();
  $('world').textContent=`Mundo ${number(k+1)}   /   ${w.area}`;
  $('boss').textContent=w.boss;
  $('tune').innerHTML=`${icon('sound')}${fontLabel[k]} <span>${w.bpm} BPM</span>`;
  $('synopsis').textContent=blurbs[k];
  $('palco').style.setProperty('--accent',lights[k]);
  $('palco').style.setProperty('--shade',dark[k]);
  active('lineup',k);playerLabels();playback();waveform(w);
  if(viewer) viewer.show(k).catch(fallback);
  if(resume)requestPlay(song);
}
function fallback(error){
  console.warn('Usando a captura estática do palco.',error);
  $('stage').classList.remove('rendered');
  $('stage').querySelector('canvas').hidden=true;
  document.querySelector('.spin').hidden=true;
  document.querySelector('.hand-pick').hidden=true;
  viewer=null;
}
try{
  if(!window.DecompressionStream)throw Error();
  viewer=makeStage($('stage'),worlds,song,{active:()=>!film.open,soft:()=>!playingMotion});
} catch (error) {fallback(error);}
for(const b of document.querySelectorAll('[data-turn]'))b.onclick=()=>viewer?.turn(Number(b.dataset.turn));
$('equalizer').innerHTML=Array.from({length:51},(_,j)=>{
  const x=12+12.66*j,h=20+Math.sin(1.72*j+.63)**2*(40+35*Math.sin(.74*j)**2);
  return `<path stroke="currentColor" stroke-width="6.5" d="M${x} ${242-h/2}v${h}"/>`;
}).join('');
$('sparks').innerHTML=Array.from({length:70},(_,j)=>{
  const x=11+(j*319%653),y=10+(j*j*71%454),r=(j%7)*.76+1.1;
  return `<path fill="currentColor" opacity="${.25+(j%5)*.13}" d="M${x} ${y}l${r*2} -${r*2.2}l-${r} ${r*2.94}z"/>`;
}).join('');
group('lineup',worlds.map((w,i)=>`<img src="${url('face'+i)}" alt=""><span><small>${number(i+1)} / ${w.instrument}</small>${w.boss}</span>`),show,true);
show(choice);

const bars=['Anel próximo','Onda externa','Primeira mira','Nova posição'];
for (const [i,name] of bars.entries()){
  const captions=[
    'As marcas ao redor de Vulkar têm três traços. O dano ocorre nas casas em vermelho.',
    'O segundo anel se abre mais longe. Ficar entre os dois raios permite preparar a próxima esquiva.',
    'O rastro aponta para a última posição de Faísca. Depois do aviso, a mira não acompanha o movimento.',
    'Vulkar marcou a nova posição. Faísca ficou na área e perdeu 15 de vida. Para escapar, saia da cruz ou atravesse a marca com uma esquiva.',
  ];
  $('measures').append(imageButton('pulse'+i,number(i+1)+' / '+name,captions[i],number(i+1)+'  '+name));
}

const pairs=[
  ['Abertura','beforehome','opening','O título ganhou uma ilustração de Faísca, atalhos de teclado e um menu que leva direto à partida.'],
  ['Refúgio','beforehome','village','A vila abre espaço para explorar o refúgio com Faísca. Cada ponto de interesse dá acesso a uma área do legado.'],
  ['Atlas','beforemap','atlas','O mapa mostra a rota de cada ilha, o guardião, os objetivos e as recompensas. As lutas de treino ficam disponíveis mesmo em fases bloqueadas.'],
  ['Talentos','beforetree','tree','Os nove talentos permanentes ganharam caminhos conectados, ilustrações e uma prévia do próximo nível.'],
  ['Habilidades','beforeskill','afterskill','As cartas mostram o efeito da escolha. As 16 habilidades podem formar oito duplas e o juramento antecipa o despertar.'],
  ['Arena','beforegame','web-game','A vida, o relógio e as ações ocupam as bordas da arena. A perspectiva isométrica foi mantida.'],
  ['Tinturas','before-looks','closet','O provador exibe o modelo em 3D, os equipamentos e as cores disponíveis. A tintura é aplicada às partes de tecido.'],
];
function inspect(after){
  const [title,a,b,note]=pairs[swap];
  open(after?b:a,title+(after?'  /  Depois':'  /  Antes'),note);
}
function selectPair(k){
  swap=k;
  const [title,a,b,note]=pairs[k];
  active('pairs',k);
  $('left-shot').src=url(a);
  $('right-shot').src=url(b);
  $('left-shot').alt=title+' antes da mudança';
  $('right-shot').alt=title+' depois da mudança';
  $('difference').textContent=note;
  $('wipe').value=50;
  $('compare-box').style.setProperty('--split','50%');
}
group('pairs',pairs.map(row=>row[0]),selectPair);
selectPair(0);
$('expand-left').onclick=()=>inspect(false);
$('expand-right').onclick=$('inspect').onclick=()=>inspect(true);
const layouts=document.querySelectorAll('[data-layout]');
for(const b of layouts)b.onclick=()=>{
  const dragging=b.dataset.layout==='drag';
  for(const tab of layouts)tab.setAttribute('aria-pressed',String(tab===b));
  $('compare-box').classList.toggle('drag',dragging);
  $('wipe').hidden=!dragging;
  $('expand-left').disabled=$('expand-right').disabled=dragging;
};
$('wipe').oninput=e=>{
  $('compare-box').style.setProperty('--split',e.target.value+'%');
  $('wipe').setAttribute('aria-valuetext',e.target.value+'% da imagem anterior');
};
const moves=[
  'Dobrar dos sinos','Fornalha viva','Fenda espectral','Raízes do silêncio','Circuito partido','Lanças da aurora'
];
const tells=[
  'A silhueta dos chifres e o sino na couraça se destacam no salto. Uma bomba acesa na casa dourada interrompe a queda.',
  'Os ombros de metal e a grelha acesa marcam o giro no ar. A aterrissagem rompe as barreiras com rachaduras.',
  'O cajado e os chifres emolduram a máscara. A marca no chão continua visível durante a subida.',
  'A flor aberta e as patas se separam do piso verde. O centro da flor aponta na direção do ataque.',
  'O núcleo elétrico fica acima das patas articuladas. No último ato, o choque troca colunas por fileiras.',
  'As pontas de gelo se destacam da neve pelo contorno. O último ato combina o anel com as diagonais.',
];
function chooseEpisode(k){
  episode=k;
  const rival=worlds[home].episodes[k];
  voice.pause();
  voice.src=rival.voice;
  $('vs').src=url('vs'+rival.n);
  $('vs').alt=`Fase ${number(rival.n)}. ${rival.name}, ${rival.title}.`;
  $('voice-copy').textContent='“'+rival.line+'”';
  $('portrait').onclick=()=>open('vs'+rival.n,rival.name+'  /  '+rival.stage,rival.line);
  active('episodes',episode);playerLabels();
}
function selectHome(k){
  home=k;
  const w=worlds[k];
  active('families',k);
  $('twins').replaceChildren(
    imageButton('before'+w.n,w.boss+' antes','Fase '+number(w.n)+' • Mesmo zoom e posição.','Antes'),
    imageButton('ink'+w.n,w.boss+' depois','Fase '+number(w.n)+' • Mesmo zoom e posição.','Depois'));
  $('rival-title').textContent=moves[k];
  $('duel-copy').textContent=tells[k];
  $('backstage').querySelector('span').textContent='Ouvir '+fontLabel[k];
  group('episodes',w.episodes.map((r,i)=>number(r.n)+' '+['Caçada','Perseguição','Duelo'][i]),chooseEpisode);
  chooseEpisode(episode);
}
$('backstage').onclick=()=>{
  show(home);
  if(song.paused)requestPlay(song);
  location.hash='palco';
  $('listen').focus({preventScroll:true});
};
group('families',worlds.map(w=>w.boss),selectHome);
selectHome(home);

const replayCopy=[
  ['A provocação de Vulkar','O retrato entra com uma fala própria. O combate espera a apresentação terminar ou ser pulada.'],
  ['O salto de Bronzo','Faísca planta na marca dourada e sai da cruz da bomba. Bronzo perde o ataque ao aterrissar.'],
  ['O peso da queda','O impacto de Vulkar levanta fragmentos. A borda vermelha e o número de dano mostram que Faísca foi atingido.'],
  ['Uma saída da horda','A teia e os feitiços deixam marcas diferentes. Uma esquiva perfeita recarrega a habilidade e concede um escudo.'],
  ['Sérac no treino','Neste trecho, o piloto usa o aviso de aterrissagem para interromper o minichefe no gelo.'],
  ['A ilha de Nivor','As rachaduras aparecem antes de o piso ceder. A arena perde as bordas enquanto os ataques ficam mais densos.'],
];
const clips=[];
let watching=true;
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries) {
    const shot=clips.find(item=>item.img===entry.target);
    shot.visible=entry.isIntersecting;
    updateClip(shot);
  }
},{rootMargin:'110px 0px'});
function updateClip(item){
  const live=playingMotion && item.visible && !film.open && watching;
  const key=live?item.id:item.id+'Still';
  if(item.img.dataset.media!==key){item.img.src=url(key);item.img.dataset.media=key;}
  item.preview.classList.toggle('replay-still',!live);
}
function refreshClips(){clips.forEach(updateClip);}
document.addEventListener('visibilitychange',()=>{watching=!document.hidden;refreshClips();});
film.addEventListener('close',refreshClips);
new MutationObserver(refreshClips).observe(film,{attributes:true,attributeFilter:['open']});
for(const [i,id] of gifs.entries()){
  const [title,copy]=replayCopy[i];
  const card=document.createElement('article');
  const preview=imageButton(id+'Still',title,copy);
  preview.onclick=()=>open(id,title,copy);
  const img=preview.querySelector('img');
  const badge=document.createElement('span');
  badge.className='gif-tag';
  badge.innerHTML=icon('play')+' GIF';
  preview.append(badge);
  const btn=document.createElement('a');
  btn.className='tool';
  btn.href='#combate';btn.download='Bomb-Rift-'+id+'.gif';
  btn.addEventListener('click',()=>{btn.href=url(id);},{once:true});
  btn.title='Baixar o GIF';
  btn.setAttribute('aria-label','Baixar GIF de '+title);
  btn.innerHTML=icon('download');
  const desc=document.createElement('div');
  desc.innerHTML=`<h3>${title}</h3><p>${copy}</p>`;
  desc.prepend(btn);
  card.append(preview,desc);
  $('replays').append(card);
  clips.push({img,preview,id,visible:false});
  observer.observe(img);
}

function motion(allow){
  playingMotion=allow;
  document.body.classList.toggle('still',!allow);
  $('motion').setAttribute('aria-pressed',String(allow));
  $('motion').innerHTML=icon(allow?'pause':'play')+`<span>${allow?'Pausar':'Ativar'} GIFs</span>`;
  $('motion').setAttribute('aria-label',allow?'Pausar GIFs e movimento no palco':'Ativar GIFs e movimento no palco');
  refreshClips();viewer?.redraw();
}
$('motion').onclick=()=>motion(!playingMotion);
motionQuery.addEventListener('change',()=>motion(!motionQuery.matches));
motion(playingMotion);

const angles=['Frente','Perfil','Costas'];
function look(){
  const {name,id,color}=outfits[dye];
  $('suit').src=url(angles[side].toLowerCase()+'-'+id);
  $('suit').alt='Faísca • '+name+', '+angles[side].toLowerCase();
  $('poses').src=url('poses-'+id);
  $('dye-name').textContent=name;
  $('visual').style.setProperty('--fabric',color);
  active('dyes',dye);active('angles',side);
}
group('angles',angles,k=>{side=k;look();});
group('dyes',outfits.map(o=>`<img alt="${o.name}" src="${url('dye-'+o.id)}" title="${o.name}">`),k=>{dye=k;look();},true);
$('prev-look').onclick=()=>{side=(side+2)%3;look();};
$('next-look').onclick=()=>{side=(side+1)%3;look();};
look();

const phoneShots=[
  [['telAtlas','Atlas e treino'],['telBook','Palco do bestiário'],['telSong','Riff vulcânico'],['cuem-plant','Alvo do salto']],
  [['fl390title','Abertura'],['fl390talents','Talentos'],['fl390draft','Escolha de habilidade'],['exact-ptdead390','Resumo do treino']],
];
function phones(k){
  active('sets',k);
  $('phones').replaceChildren(...phoneShots[k].map(([id,name])=>{
    const fig=document.createElement('figure'),caption=document.createElement('figcaption');
    caption.textContent=name;
    fig.append(imageButton(id,name,'Captura de celular em 390 × 844.'),caption);
    return fig;
  }));
}
group('sets',['Luta e treino','Menus e progresso'],phones);
phones(0);

for (const [key,id] of [['training','atlasSolo'],['book','bestiary']]) {
  const button=$(key);
  button.onclick=()=>{
    const caption=button.parentElement;
    open(id,caption.querySelector('h3').textContent,caption.querySelector('p').textContent);
  };
}
