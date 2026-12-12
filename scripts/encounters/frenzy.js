// These clips open the real hand and use normal in-game controls. No tiles,
// health, deck or spawn timers are adjusted by the director.
async ({member,kind,stage})=>{
  const { decide }=await import('/qa/frenzy-controls.js');
  const dev=window.bombRiftDev, scene=dev.scene(), {sound}=dev;
  sound.init();
  await Promise.all([document.fonts.ready,scene.horde.ready,scene.heroReady]);
  const log=[];
  const keep=new Set(['upgrade','skill','mastery','bomb','dash','perfectDash','blocked','hurt','dead',
    'enemyCast','enemyWindup','mimicAwake','enemyMend','enemyHit','kill','frenzyStart','frenzyWave',
    'pulseHit','rehearsalComplete']);
  const actual=scene.handle.bind(scene);
  scene.handle=e=>{
    if (keep.has(e.type)) log.push({
      t:+(performance.now()/1000).toFixed(3),type:e.type,source:e.entityType,
      name:e.name,count:e.count,waves:e.waves,wave:e.wave,
    });
    actual(e);
  };
  dev.actions.practice(member);
  const g=dev.game, world=g.biome.id;
  if(g.round!==stage || g.frenzyPractice!==member)throw Error('Wrong rehearsal');
  for(let i=0;i<4;i++)dev.actions['zoom-in']();
  const attacks=[1.5,3.7,6.25,9.9,12.6];
  const schedule={beetle:[1.65,4.5,8.16],wisp:[.6,3.6,6.6],
    oracle:[.3,2.66,5.83,9],mimic:[.3,2.66,5.83,9]}[member]||attacks;
  const camera=scene.renderer;
  let end=Infinity, started=false, seen=false;
  const next=g.offers[2];
  document.querySelectorAll('.draft-card')[2].focus();
  window.take={
    log,
    before(t) {
      if (!started && t>=2.6) {
        started=true;
        document.querySelectorAll('.draft-card')[2].click();
      }
      if(!g.active)return;
      const i=Math.round(g.totalTime*60);
      if (i/60>=schedule[0]) {
        schedule.shift();
        g.plantBomb();
      }
      if(i%6===0)decide(g);
    },
    after(t) {
      if (g.active && scene.horde.batches.get(member)?.mesh.count>0)seen=true;
      if (g.phase==='intermission' || g.phase==='dead')end=Math.min(end,t+2.4);
      if (started && g.phase==='upgrade')throw Error('Unexpected second draft');
    },
    stopped:()=>performance.now()/1000>=end,
    inspect:()=>({
      time:performance.now()/1000,game:g.phase,world,log,actor:seen && member,
      spark:scene.playerMesh.userData.pose.native, audio:sound.ctx.currentTime,
      density:camera.getPixelRatio(),msaa:scene.composer.readBuffer.samples,
      webgl:camera.getContext().getError(),
    }),
  };
  return {world,kind,stage,member,skill:next.mastery};
}
