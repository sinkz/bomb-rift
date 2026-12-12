(() => {
  const $=id=>document.getElementById(id);
  const {roster,preview}=JSON.parse($('lineup').textContent);
  const {frames,portraits}=JSON.parse($('archive').textContent);
  const film=$('film'), hero=$('start'), loop=$('loop'), all=$('all');
  const cc=$('cc'), speed=$('speed'), toggle=$('toggle');
  const controls=$('chapters'), cues=$('cues');
  const caption=window.VTTCue && film.addTextTrack('captions','Falas','pt-BR');
  const relative=preview?'../../../standalone/':'';
  const keyOf=item=>item.key||item.id;
  const seconds=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const pressed=el=>el.getAttribute('aria-pressed')==='true';
  const playbackSpeed=()=>pressed(speed) ? .5 : 1;
  const press=(el,v)=>el.setAttribute('aria-pressed',String(v));
  const stageId=c=>({solo:'solo',strike:'golpe',duel:'duelo',champion:'minichefe'})[c.kind];
  const face=(node,i)=>node.style.setProperty('--pos',i%3*50+'% '+Math.floor(i/3)*100+'%');
  const button=(container,html,click)=>{
    const b=document.createElement('button');
    b.innerHTML=html;
    b.onclick=click;
    container.append(b);
    return b;
  };
  const total=roster.reduce((sum,item)=>sum+item.duration,0);
  $('total').textContent=seconds(total);
  document.querySelector('.bars').innerHTML=Array.from({length:42},(_,i)=>{
    const h=18+Math.round(66*Math.abs(Math.cos(i*.47)*Math.sin(i*1.96)));
    return '<i style="height:'+h+'%;animation-delay:-'+(i*19%100)*.01+'s"></i>';
  }).join('');
  const tabs=roster.map(item=>{
    const tab=button($('roster'),'<i></i><span></span>',()=>select(item));
    face(tab,item.key?item.index:5);
    tab.querySelector('span').textContent=item.key?item.name:'Habilidades';
    tab.style.setProperty('--color',item.tone);
    tab.classList.toggle('skills',!item.key);
    return tab;
  });

  // Only decode the selected world's recording. Older browsers decode in
  // chunks so the fallback doesn't allocate millions of array entries.
  function filmUrl(id){
    if(preview)return id+'.mp4';
    const data=$('film-'+id).textContent;
    const parts=[];
    if(Uint8Array.fromBase64)parts.push(Uint8Array.fromBase64(data));
    else for(let i=0;i<data.length;i+=65536) {
      const s=atob(data.slice(i,i+65536)), part=new Uint8Array(s.length);
      for(let j=0;j<s.length;j++)part[j]=s.charCodeAt(j);
      parts.push(part);
    }
    return URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));
  }

  let item,current,chapter,source,raf,takeTime=0,viewHint,runLeft=0;
  function showError(message){
    $('fault').textContent=message;
    $('fault').hidden=false;
  }
  function updateCaptions(){
    cc.hidden=!caption||!item.key;
    if(!caption)return;
    caption.mode='hidden';
    for(const cue of [...caption.cues])caption.removeCue(cue);
    for(const {caption:line} of item.chapters)if(line){
      const cue=new VTTCue(line.start,line.end,line.actor+'  /  '+line.line);
      cue.line=3;
      caption.addCue(cue);
    }
    caption.mode=pressed(cc)?'showing':'hidden';
  }
  function select(next,auto=false) {
    cancelAnimationFrame(raf);
    film.pause();
    item=next;
    if(!auto){ runLeft=0;press(all,false); }
    hero.hidden=auto;
    film.controls=auto;
    const last=source;
    $('fault').hidden=true;
    source=filmUrl(item.id);
    film.src=source;
    if(last&&!preview)URL.revokeObjectURL(last);
    film.defaultPlaybackRate=film.playbackRate=playbackSpeed();
    updateCaptions();
    current=-1;chapter=null;takeTime=0;
    document.documentElement.style.setProperty('--tone',item.tone);
    document.body.dataset.world=item.id;
    tabs.forEach((el,i)=>press(el,item===roster[i]));
    $('models').title=item.key?'Comparar os modelos de '+item.name:'Comparar os modelos dos guardiões';
    $('world').textContent=item.area;
    $('artist').textContent=item.name;
    $('subtitle').textContent=item.title;
    $('instrument').textContent=item.key?item.instrument+'  ·  '+item.bpm+' BPM':'Rara  /  Épica  /  Lendária';
    $('portrait').hidden=!item.key;
    document.querySelector('.loot').hidden=!!item.key;
    if(item.key)$('portrait').src=portraits[item.id];
    $('duration').textContent=seconds(item.duration);
    hero.setAttribute('aria-label','Assistir com som · '+item.name);
    film.setAttribute('aria-label','Bomb Rift · '+(item.key?item.name:item.area));
    controls.replaceChildren();
    item.chapters.forEach((c,i)=>{
      const b=button(controls,'<img alt=""><span><small></small><b></b></span><time></time><i></i>',
        ()=>go(c.from,true));
      b.querySelector('img').src=frames[item.id][i];
      b.querySelector('small').textContent=String(i+1).padStart(2,'0')+'   /   '+c.sub;
      b.querySelector('b').textContent=c.label;
      b.querySelector('time').textContent=seconds(c.from);
    });
    display(0);
    if(auto)play();
  }
  function showChapter(index) {
    current=index;
    chapter=item.chapters[current];
    viewHint=null;
    [...controls.children].forEach((b,i)=>b.setAttribute('aria-current',String(index===i)));
    const train=$('train');
    train.href=relative+'BOMB-RIFT.html'+(chapter.link?'#'+chapter.link:'');
    train.querySelector('span').textContent=chapter.link?'Treinar':'Jogar';
    train.title=chapter.link?'Abrir o treino da fase '+chapter.stage+' e apertar Enter':'Abrir Bomb Rift';
    cues.replaceChildren();
    for(const [name,t] of chapter.points){
      const cue=button(cues,'',()=>go(t,true));
      cue.textContent=name;
      cue.title='Assistir a partir de '+seconds(t);
    }
    const hash='#'+keyOf(item)+'/'+(stageId(chapter)||String(current+1));
    if(location.hash!==hash)history.replaceState(null,'',hash);
  }
  function until(i) {return item.chapters[i+1]?.from??item.duration}
  function compareAt(t){
    let target=relative+'MODELOS-3D.html';
    let pose=relative+'ELENCO-3D.html#';
    const c=chapter,frame=(Math.floor(30*t+.001)+1)/30;
    const frozen=hero.hidden && film.paused;
    $('models').hidden=!item.key || c.kind==='champion';
    if(c.kind==='champion'){
      let clip='Entrance',elapsed;
      if(frame>=c.reply && c.returned) {
        clip='Stagger';elapsed=frame-c.reply;
      } else if(frame>=c.slam) {
        clip='Echo';
        elapsed=frame<=c.reply ? .88*(frame-c.slam)/(c.reply-c.slam) : .88+frame-c.reply;
        if(elapsed>1.6){clip='Idle';elapsed-=1.6;}
      } else if(frame>=c.call) {
        clip='Leap';elapsed=.88*(frame-c.call)/(c.slam-c.call);
      }
      pose+=c.key+'/'+clip;
      if(frozen && Number.isFinite(elapsed))pose+='?t='+elapsed.toFixed(4);
    } else if(item.key){
      // A capture frame follows two complete 60 Hz ticks. Convert the time
      // of the displayed frame back to the rig's own playhead. The lead-in
      // of a strike can be stretched by the game, its recovery is fixed.
      let clip='Solo',seconds;
      if(c.kind==='solo' && frame>=c.soloAt && frame-c.soloAt<960/item.bpm)
        seconds=frame-c.soloAt;
      if(c.kind==='duel')clip=t<c.signatureAt?'Entrance':'Attack';
      if(c.kind==='strike'){
        const leaving=frame>=c.leaveAt;
        clip=leaving?'Escape':'Strike';
        if(leaving)seconds=frame-c.leaveAt;
        else if(frame>=c.swingAt&&frame<=c.impactAt+.6)
          seconds=frame<c.impactAt?(frame-c.swingAt)/(c.impactAt-c.swingAt):1+frame-c.impactAt;
      }
      target+='?chefe='+item.key+'&anim='+clip;
      pose+=item.key+'/'+clip;
      if(frozen && Number.isFinite(seconds)){
        target+='&pausa=1&tempo='+seconds.toFixed(4);
        pose+='?t='+seconds.toFixed(4);
      }
    } else pose+='spark/'+(current===3?'Plant':current===1?'Block':'Cheer');
    if($('dressing').getAttribute('href')!==pose)$('dressing').href=pose;
    if($('models').getAttribute('href')!==target)$('models').href=target;
  }
  function display(t) {
    const index=Math.max(0,item.chapters.findLastIndex(c=>c.from<=t+.001));
    if(index!==current)showChapter(index);
    compareAt(t);
    const p=(t-chapter.from)/(until(index)-chapter.from);
    controls.children[index].style.setProperty('--progress',Math.max(0,Math.min(1,p))*100+'%');
    const active=chapter.points.findLastIndex(([,at])=>t+.001>=at);
    [...cues.children].forEach((el,i)=>{
      const selected=active===i;
      if(el.classList.contains('lit')!==selected)el.classList.toggle('lit',selected);
    });
    const time=seconds(t)+' / '+seconds(item.duration);
    if($('time').textContent!==time)$('time').textContent=time;
    const hint=t>=chapter.leap?.time?chapter.leap:chapter.hint;
    const wave=chapter.sequence?.findLast(s=>s.time<=t+.001);
    if((wave||hint)!==viewHint) {
      viewHint=wave||hint;
      $('move').textContent=hint.name+(wave?'  ·  '+(chapter.sequence.indexOf(wave)+1)+'/4':'');
      $('tip').textContent=hint.tip;
      $('map').innerHTML=wave?.diagram||hint.diagram||'<i></i>';
      if(hint.crest!=null)face($('map'),hint.crest);
    }
  }
  function watch(){
    cancelAnimationFrame(raf);
    const now=film.readyState?film.currentTime:takeTime;
    if(!film.paused&&pressed(loop)&&now>=until(current)-.003){
      film.currentTime=chapter.from;
      display(chapter.from);
    }else display(now);
    if(!film.paused)raf=requestAnimationFrame(watch);
  }
  function reveal() {
    hero.hidden=true;
    film.controls=true;
  }
  function play(){
    reveal();
    const active=source;
    film.play().catch(err=>{
      if(active!==source||err.name==='AbortError')return;
      if(err.name==='NotAllowedError')return;
      showError('O vídeo exige um navegador com suporte a MP4 e H.264.');
    });
  }
  function go(time,resume){
    if(!resume)film.pause();
    reveal();
    takeTime=Math.max(0,Math.min(time,item.duration-1/60));
    if(film.readyState)film.currentTime=takeTime;
    display(takeTime);
    if(resume)play();
  }
  function step(by){
    const t=film.readyState?film.currentTime:takeTime;
    go((Math.floor(t*30+.001)+by+.1)/30,false);
  }
  function startAll(){
    if(pressed(all)){press(all,false);runLeft=0;return}
    runLeft=roster.length;
    press(loop,false);press(all,true);
    select(roster[0],true);
  }
  $('models').onclick=$('train').onclick=()=>film.pause();
  hero.onclick=()=>{play();toggle.focus({preventScroll:true})};
  toggle.onclick=()=>film.paused?play():film.pause();
  speed.onclick=()=>{
    press(speed,!pressed(speed));
    film.defaultPlaybackRate=film.playbackRate=playbackSpeed();
  };
  loop.onclick=()=>{
    press(loop,!pressed(loop));
    press(all,false);runLeft=0;
    if(pressed(loop))go(chapter.from,true);
  };
  cc.onclick=()=>{press(cc,!pressed(cc));caption.mode=pressed(cc)?'showing':'hidden'};
  all.onclick=startAll;
  $('back').onclick=()=>step(-1);
  $('forward').onclick=()=>step(1);
  film.onloadedmetadata=()=>{
    if(takeTime)film.currentTime=takeTime;
    film.playbackRate=playbackSpeed();
    watch();
  };
  film.onerror=()=>showError('Não foi possível ler esta gravação. Abra o HTML em um navegador que reproduza MP4 com H.264.');
  film.onplay=()=>{toggle.classList.add('playing');toggle.setAttribute('aria-label','Pausar');watch()};
  film.onpause=()=>{toggle.classList.remove('playing');toggle.setAttribute('aria-label','Assistir');watch()};
  film.onseeked=watch;
  film.onended=()=>{
    if(pressed(loop))go(chapter.from,true);
    else if(pressed(all)&&--runLeft>0)select(roster[roster.indexOf(item)+1],true);
    else{press(all,false);runLeft=0}
  };
  caption?.addEventListener('cuechange',()=>press(cc,caption.mode==='showing'));
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.target===film)return;
    if(e.key===' '&&!e.target.closest('button,a,summary'))toggle.click();
    else if(e.key===',')step(-1);
    else if(e.key==='.')step(1);
    else if(/^[1-4]$/.test(e.key))go(item.chapters[Number(e.key)-1].from,true);
    else return;
    e.preventDefault();
  });
  function openLink(){
    const [key,part]=location.hash.slice(1).split('/');
    select(roster.find(r=>keyOf(r)===key)||roster[0]);
    const c=item.chapters.find((el,i)=>(stageId(el)||String(i+1))===part);
    if(c?.from)go(c.from,false);
  }
  window.addEventListener('hashchange',openLink);
  openLink();
})();
