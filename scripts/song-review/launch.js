// This script is injected only into the private, single-file review copy.
const ui=document.querySelector('#soundcheck');
const el=s=>ui.querySelector(s);
const menu=el('#review-menu'),booth=el('#review-voices');
const store=new Map([['bomb-rift-language','pt-BR']]);
const memory={
  getItem:key=>store.get(String(key))??null,setItem:(key,value)=>store.set(String(key),String(value)),
  removeItem:key=>store.delete(String(key)),clear:()=>store.clear(),
  key:i=>Array.from(store.keys())[i]??null,get length(){return store.size;},
};
// Never fall through to the real save if the page is opened in a browser
// where replacing the storage getter is disallowed.
Object.defineProperty(window,'localStorage',{value:memory,configurable:false});
let ready;
window.reviewReady=new Promise(resolve=>{ready=resolve;});
const voices=library.voices;
const recording=new Audio();
let actor=3,clip=0,locale='pt';
const tabs=el('#check-cast'),clips=el('#check-clips');
const actorName=()=>actor===12 && locale==='en'?'Spark Zero':voices[actor].name;
function drawClip(play) {
  const line=voices[actor].lines[clip];
  el('#check-actor').textContent=actorName();
  el('blockquote').textContent='“'+line[locale]+'”';
  el('#check-lang').textContent=locale==='pt'?'PT-BR ⇄ EN':'EN ⇄ PT-BR';
  [...clips.children].forEach((e,i)=>e.setAttribute('aria-pressed',i===clip));
  if (play) {
    recording.src=line[locale+'Track'];
    recording.play().catch(()=>{});
  }
}
function listen(index,play=true) {
  actor=index;clip=0;
  const tile=Math.floor(index/2);
  [...tabs.children].forEach((e,i)=>e.setAttribute('aria-pressed',i===index));
  const sprite=document.createElement('span');
  if (index===12) sprite.className='check-zero';
  else {
    sprite.className='guardian-art'+(index%2?'':' champion-art');
    sprite.style.backgroundPosition=(tile%3*50)+'% '+Math.floor(tile/3)*100+'%';
  }
  el('#check-character').replaceChildren(sprite);
  const names=index===12?['Uma queda','Duas quedas','Sem esquivar','Própria bomba']:['Uma queda','Duas quedas','Vitória','Derrota no solo'];
  clips.replaceChildren(...voices[index].lines.map((line,i)=>{
    const button=document.createElement('button');
    button.textContent=names[i];
    button.onclick=()=>{clip=i;drawClip(true);};
    return button;
  }));
  drawClip(play);
}
voices.forEach(({name},i)=>{
  const button=document.createElement('button');
  const number=document.createElement('b');
  number.textContent=i===12?'Ø':String(i+1).padStart(2,'0');
  button.append(number,name);
  button.onclick=()=>listen(i);
  tabs.append(button);
});
el('#check-voices').onclick=()=>{
  menu.hidden=true;booth.hidden=false;
  listen(actor);el('#check-again').focus();
};
el('#check-exit').onclick=()=>{
  recording.pause();menu.hidden=false;booth.hidden=true;
  el('#check-voices').focus();
};
el('#check-lang').onclick=()=>{locale=locale==='pt'?'en':'pt';drawClip(true);};
el('#check-again').onclick=()=>drawClip(true);
ui.oncancel=e=>{e.preventDefault();if(!booth.hidden)el('#check-exit').click();};
ui.showModal();
for(const button of ui.querySelectorAll('[data-play]'))button.onclick=()=>{
  const mode=button.dataset.play;
  const end=mode==='home',retry=mode==='rematch',key=mode==='key';
  const entry=mode==='opening';
  const state=mode==='echoes'?library.echoes:entry?{version:1}:{
    version:1,opened:true,seals:library.seals,voice:'lume',
    build:{power:2,range:3,dash:2},crossed:end||key||retry,
    victories:end?2:key?1:0,encoreWins:end?1:0,
    defeats:retry?1:0,retries:{normal:{streak:retry?1:0,bomb:retry}},
    endings:end?['duet']:[],glow:end,
  };
  memory.setItem('bomb-rift-song-v1',JSON.stringify(state));
  recording.pause();
  ui.close();ui.remove();ready();
  const start=()=>{
    if(!document.querySelector('.title-pick'))return requestAnimationFrame(start);
    const click=selector=>document.querySelector(selector).click();
    const song=id=>click('#song-stage [data-song="'+id+'"]');
    if (entry) {
      click('.title-pick[data-action=atlas]');
      click('#atlas [data-action=start]');
    } else if(end || mode==='echoes') {
      click('.title-pick[data-action=refuge]');
    } else {
      click('#launch [data-action=song]');
      if(key)song('cadence');
      else if(mode==='memories')click('#song-stage [data-value=ruins]');
      else if(retry || mode==='duel') {song('gate');song('cross');}
    }
  };
  requestAnimationFrame(start);
};
