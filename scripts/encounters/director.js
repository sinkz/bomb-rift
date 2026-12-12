// Local training scenarios for the review page. Directions, dashes, bomb
// placements, warnings, contacts, damage, floor changes and exits go through
// the actual game. Only the initial conditions of each take are arranged.
async ({stage,kind}) => {
  const dev=window.bombRiftDev, scene=dev.scene(), {sound,intro}=dev;
  const {skillById}=await import('/src/skills.js');
  sound.init();
  dev.actions.practice(stage,kind==='solo',kind==='strike',kind==='champion');
  // The existing four zoom steps leave the gameplay camera untouched.
  for (let i=0;i<4;i++) dev.actions['zoom-in']();
  const g=dev.game, p=g.player, world=g.biome.id, seat=g.bossSeat;
  const log=[];
  const record=(type,data={})=>log.push({t:+(performance.now()/1000).toFixed(3),type,...data});
  const when=type=>log.find(e=>e.type===type)?.t;
  const since=(type,t)=>t-(when(type)??Infinity);
  const point=o=>[o.x,o.z];
  const actual=scene.handle.bind(scene);
  scene.handle=e=>{
    switch(e.type) {
      case 'warning':
        record('warning',{move:e.name||e.move,bar:e.solo?.bar,duration:e.duration});break;
      case 'slamLanded':
        record(e.response?'reply':e.parry?'counter':'slam',{target:e.target,kind:e.kind});break;
      case 'soloImpact':
        record('wave',{bar:e.bar,echoes:e.echoes,reflected:e.reflected});break;
      case 'barriersBroken':
        record('rubble',{stone:e.cells.filter(c=>c.tile===1).length,wood:e.cells.filter(c=>c.tile===2).length});break;
      case 'boss':case 'champion':case 'soloStart':case 'instrumentHit':case 'bossImpact':
      case 'bossFlee':case 'bossRouted':case 'bossDefeated':case 'bossSignature':
      case 'bossEntrance':case 'arenaReshape':case 'bossEntranceBeat':
      case 'perfectDash':case 'dash':case 'bomb':case 'hurt':case 'blocked':case 'enemyHit':
      case 'upgrade':case 'skill':case 'mastery':case 'bossPhase': case 'bossStagger':
        record(e.type,{name:e.name||e.move||e.kind,at:point(p),damage:e.amount});break;
    }
    actual(e);
  };
  const tile=(dx,dz,v)=>{
    const x=seat.x+dx, z=seat.z+dz;
    if (x<1||x>=g.width-1||z<1||z>=g.height-1||g.isVoid(x,z)||
        (x===g.cacheCell?.x && z===g.cacheCell.z)) return;
    if (g.grid[z][x]===2) g.cratesTotal--;
    if (v===2) g.cratesTotal++;
    g.grid[z][x]=v;
  };
  g.enemies=[];
  g.hazardClock=g.spawnClock=Infinity;
  if (kind==='strike') {
    // Use the playable strike drill. Remove the free practice shield so
    // the first blow shows contact, directional feedback and health loss.
    Object.assign(p,{ward:0,invincible:0});
  }
  if (kind==='cards') {
    // Trigger a draft before the trial reaches its encounter.
    g.elapsed=15;
    g.stats.choices=6;
    g.level=7;
    g.crystals=68;
    g.skillLevels={power:4};
    p.damage+=4;
    for(let x=-3;x<=2;x++) tile(x,3,0);
    tile(1,2,0);tile(1,1,0);
    scene.buildArena();
  }
  if (kind==='solo') {
    // Material on both rings makes it easier to see which tiles fracture.
    tile(2,0,1);tile(-2,0,2);tile(0,-4,1);tile(4,0,2);
    for(let x=-3;x<=3;x++) tile(x,3,0);
    scene.buildArena();
  }
  await Promise.all([scene.heroReady,scene.horde.ready,scene.prepareBoss(), intro.prepare(g.stage), sound.solos.load(world),
    sound.instruments.load(world),document.fonts.ready]);
  if(!intro.buffer||!sound.solos.cache.get(world)||!sound.instruments.buffers.has(world)||
     scene.bossStatus!=='ready') throw new Error('Missing native models or audio');
  if(kind==='strike') {
    g.tick(1/60);
    dev.pump();
    intro.close();
    sound.effects.stop();
    // Last response of act II. A successful bomb counter routes the boss.
    const b=g.boss;
    Object.assign(b,{phase:2,enraged:true,attackIndex:1,entranceTimer:0,musicTime:0,
      cooldown:.6,attackCooldown:4.5,hp:Math.floor(.30*b.maxHp)+3});
    g.spawnClock=Infinity;
    if (!intro.farewell) throw new Error('Missing exit line');
  }
  const mark=()=>g.warnings.find(w=>w.bossId||w.champion);
  const dash=(x,z)=>{p.facing=[x,z];return g.dash()};
  const once=new Set();
  function doOnce(id,condition,action) {
    if (condition && !once.has(id) && action()!==false) once.add(id);
  }
  function playSolo(w) {
    if (!w?.solo) return;
    const bar=w.solo.bar;
    // Walk toward the inner ring, across the outer one and then away
    // from each of the two recorded player positions.
    doOnce(0,bar===0&&w.timer<.77,()=>g.move(1,0));
    doOnce(1,bar===1&&w.timer<.66,()=>g.move(1,0));
    doOnce(2,bar===2&&w.timer<.20,()=>dash(1,0));
    if (['forge','abyss','storm'].includes(world)) {
      doOnce(3,bar===3&&w.timer<.19,()=>dash(-1,0));
      return;
    }
    doOnce(3,bar===3&&w.timer<1.06,()=>g.move(-1,0));
    doOnce(4,bar===3&&w.timer<.79,()=>g.move(-1,0));
    doOnce(5,bar===3&&w.timer<.52,()=>g.move(-1,0));
  }
  function playStrike(w,t) {
    doOnce('retreat',since('instrumentHit',t)>.31,()=>dash(1,0));
    if (w?.pursuit) {
      doOnce('bait',w.timer<1.13,()=>g.plantBomb());
      doOnce('first',w.timer<.83,()=>g.move(0,1));
      doOnce('corner',w.timer<.58,()=>g.move(1,0));
    }
  }
  function playCards(t) {
    const open=ids=>{
      if (!g.openUpgrade()) throw new Error('Draft did not open');
      g.offers=ids.map(skillById);
      dev.pump();
    };
    doOnce('draft',t>.42,()=>open(['range','speed','fuse']));
    doOnce('change',t>2.16,()=>{
      if (!g.reroll()) throw new Error('No reroll');
      record('reroll');
      g.offers=['afterglow','vampire','ward'].map(skillById);
      dev.pump();
    });
    doOnce('pick',t>4.63,()=>g.chooseSkill('ward'));
    doOnce('draw',t>5.34,()=>{g.level++;open(['chain','shrapnel','power'])});
    doOnce('take',t>8.77,()=>g.chooseSkill('power'));
    doOnce('place',t>9.14,()=>g.plantBomb());
    doOnce('clear',t>9.74,()=>dash(1,0));
    doOnce('move',t>10.17,()=>g.move(0,-1));
    doOnce('safe',t>10.45,()=>g.move(0,-1));
  }
  let previous='', announced=false, end=Infinity;
  window.take={
    log, before(t) {
      if (intro.active) return;
      const w=mark();
      if (kind==='solo') playSolo(w);
      if (kind==='strike') playStrike(w,t);
      if (kind==='cards') playCards(t);
      if (kind==='champion') {
        doOnce('evade',w?.reply&&w.timer<.24,()=>dash(1,0));
        // Three exposed finishes and three returns. Only use the second
        // dash if the first actually earned its cooldown refund.
        if (['ruins','abyss','storm'].includes(world))
          doOnce('reply',w?.response&&w.timer<.32,()=>dash(0,world==='abyss'?1:-1));
      }
      if (kind==='duel') {
        doOnce('dodge',w?.signature&&w.timer<.2,()=>dash(1,0));
      }
    },
    after(t) {
      const b=g.boss, w=mark(), state=intro.active?'intro':g.transition?.kind||g.phase;
      if (state!==previous) { record(state,{at:point(p)}); previous=state; }
      if (!announced && intro.source) {record('voice',{seconds:intro.source.buffer.duration});announced=true;}
      if (intro.leaving && !when('exitVoice')) record('exitVoice',{seconds:intro.farewell.duration});
      if (w?.pursuit && !when('pursuit')) record('pursuit',{landing:w.landing,at:point(p)});
      if (w?.slam && w.timer<=w.slam.flight && !when('air')) record('air');
      // Begin at a particular point in the attack cycle. The AI chooses
      // the actual footprint, locks and resolves it exactly as in play.
      if (g.finale) g.spawnClock=Infinity;
      if (kind==='champion' && when('reply')) end=when('reply')+1.18;
      if (kind==='duel') {
        doOnce('signature',!!b,()=>Object.assign(b,{hp:Math.max(1,Math.floor(.25*b.maxHp)),entranceTimer:0}));
        if (when('bossImpact')) end=when('bossImpact')+1.07;
      }
      if (kind==='strike' && when('bossFlee')) end=when('bossFlee')+3.16;
      if (kind==='solo' && log.filter(e=>e.type==='wave').length===4) end=log.filter(e=>e.type==='wave')[3].t+1.01;
      if (kind==='cards') end=12.3;
    },
    stopped:()=>performance.now()*.001>=end,
    inspect:()=>({time:performance.now()/1000,game:g.phase,world,log,
      density:scene.renderer.getPixelRatio(),msaa:scene.composer.readBuffer.samples,
      actor:scene.objects.get(g.finale?.id)?.userData.actor?.key,
      spark:scene.playerMesh.userData.pose.native,
      voice:sound.solos.voice?.world, audio:sound.ctx.currentTime, status:scene.bossStatus,
      player:point(p),hp:p.hp,boss:g.boss?.hp,webgl:scene.renderer.getContext().getError()}),
  };
  return {world,kind,stage};
}
