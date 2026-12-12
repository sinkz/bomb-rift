// Injected into a local Vite tab by capture.py before the game boots.
// Render the game's audio graph in blocks. Simulation, HUD timers, CSS and
// the mixer can all wait while a high-resolution screenshot is compressed.
(() => {
  const hz=48000, length=43;
  let now=0, index=0, frame, mix;
  const paint=window.requestAnimationFrame.bind(window);
  const timers=new Map(), starts=new WeakMap();
  const timeout=window.setTimeout.bind(window), clear=window.clearTimeout.bind(window);
  performance.now=()=>now;
  window.requestAnimationFrame=cb=>{
    if (cb.name!=='frame' || !String(cb).includes('intro.frame')) return paint(cb);
    frame=cb;
    return -1;
  };
  let key=0;
  window.setTimeout=(cb,delay,...args)=>{
    if (delay<100 || !delay || typeof cb!=='function') return timeout(cb,delay,...args);
    timers.set(--key,[now+delay,()=>cb(...args)]);
    return key;
  };
  window.clearTimeout=id=>timers.delete(id) || clear(id);
  window.AudioContext=class extends OfflineAudioContext {
    constructor() { super(2,hz*length,hz); }
    get state() { return 'running'; }
  };
  function pose() {
    for(const a of document.getAnimations()) {
      if (!starts.has(a)) {
        // Keep negative CSS delays, which are part of the keyframe effect.
        starts.set(a,now);
        a.pause();
      }
      a.currentTime=now-starts.get(a);
    }
  }
  async function advance() {
    const {sound:{ctx}}=window.bombRiftDev;
    if (!frame) throw new Error('Vite frame loop not registered');
    now=++index*1000/60;
    if(now>(length-1)*1000) throw new Error('Capture exceeded available PCM');
    const suspended=ctx.suspend(Math.round(index*hz/60/128)*128/hz);
    if (!mix) mix=ctx.startRendering();
    else await ctx.resume();
    await suspended;
    for(const [id,[target,run]] of timers) if (target<=now) {
      timers.delete(id);
      run();
    }
    window.take.before(index/60);
    frame(now+.00001);
    window.take.after(index/60);
    pose();
  }
  async function audio() {
    const {sound:{ctx}}=window.bombRiftDev;
    await ctx.resume();
    const pcm=await mix, left=pcm.getChannelData(0),right=pcm.getChannelData(1);
    const out=new Int16Array(Math.ceil((now*.001+.12)*hz)*2);
    let peak=0;
    for(let i=0;i<out.length/2;i++) {
      const l=left[i],r=right[i];
      peak=Math.max(peak,Math.abs(l),Math.abs(r));
      out[2*i]=Math.round(32767*Math.max(-1,Math.min(l,1)));
      out[2*i+1]=Math.round(32767*Math.max(-1,Math.min(r,1)));
    }
    return new Promise(resolve=>{
      const f=new FileReader();
      f.onload=()=>resolve({peak,uri:f.result});
      f.readAsDataURL(new Blob([out]));
    });
  }
  window.studio={
    async step(count) {
      for(let i=0; i<count; i++) await advance();
      return window.take.stopped();
    },
    audio,
  };
  // One seed for decorative particles. Training has its own, separate RNG.
  let seed=41087;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
})();
