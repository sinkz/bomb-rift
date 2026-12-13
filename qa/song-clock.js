// Fixed-frame digital capture. The original app owns the presentation,
// mix, visuals and simulation. Only the clocks and capture target change.
(() => {
  const capture=window.capture={time:0,active:false};
  const SECOND=1000;
  let raf=new Map(), counter=0;
  const timers=new Map(),animations=new WeakMap();
  const later=window.setTimeout.bind(window),cancel=window.clearTimeout.bind(window);
  window.requestAnimationFrame=fn=>{const key=++counter;raf.set(key,fn);return key};
  window.cancelAnimationFrame=id=>raf.delete(id);
  Object.defineProperty(performance,'now',{value:()=>capture.time*SECOND});
  window.setTimeout=(fn,delay,...args)=>{
    if (!capture.active || delay<90 || typeof fn!=='function')return later(fn,delay,...args);
    const id=-(++counter);
    timers.set(id,{at:capture.time*SECOND+delay,run:()=>fn(...args)});
    return id;
  };
  window.clearTimeout=id=>{if(id<0)timers.delete(id);else cancel(id);};
  window.AudioContext=function() {
    const ctx=new OfflineAudioContext(2,48000*100,48000);
    capture.ctx=ctx;
    capture.next=ctx.resume.bind(ctx);
    Object.defineProperty(ctx,'state',{get:()=> 'running'});
    return ctx;
  };
  capture.arm=async()=>{
    const ctx=capture.ctx;
    capture.active=true;
    const boundary=ctx.suspend(0);
    capture.result=ctx.startRendering();
    await boundary;
  };
  capture.frame=async t=>{
    const ctx=capture.ctx;
    if (t>capture.time) {
      const boundary=ctx.suspend(t);
      await capture.next();
      await boundary;
    }
    capture.time=t;
    const fns=raf;raf=new Map();
    for(const [id,task] of timers)if(task.at<=t*SECOND){
      timers.delete(id);
      task.run();
    }
    if(capture.steer)await capture.steer(t);
    for (const fn of fns.values())fn(t*SECOND);
    for(const a of document.getAnimations()) {
      if(!animations.has(a)){
        animations.set(a,t);
        a.pause();
      }
      a.currentTime=(t-animations.get(a))*SECOND;
    }
    const d=bombRiftDev, film=d.story.film;
    const line=d.intro.active ? d.intro.loading : film?.cue.id;
    return {line,seconds:d.game.totalTime,phase:d.game.phase,page:d.story.page,done:!!capture.done};
  };
  capture.finish=async()=>{
    capture.active=false;
    await capture.next();
    const mixed=await capture.result;
    capture.channels=[mixed.getChannelData(0),mixed.getChannelData(1)];
  };
  capture.pcm=([start,n])=>{
    const samples=new Int16Array(n*2);
    for(let i=0;i<n;i++)for(let ch=0;ch<2;ch++)
      samples[2*i+ch]=Math.round(32767*Math.max(-1,Math.min(1,capture.channels[ch][i+start])));
    const bytes=new Uint8Array(samples.buffer);
    let s='';
    for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(s);
  };
})();
