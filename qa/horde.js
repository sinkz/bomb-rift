import * as T from 'three';
import { animateEnemy } from '../src/arena-monsters.js';
import { hordePose, HordeBatch } from '../src/horde-model.js';
import { ENEMY_NAMES } from '../src/campaign.js';

const types=Object.keys(ENEMY_NAMES).filter(t=>t!=='sentinel');

// Keep resolution, projection, animation clock, instance distribution and
// lighting fixed. Count only the colour pass for the horde, not the arena,
// particles, shadows, HUD or post-processing draws.
export function benchmark(arena) {
  const {renderer}=arena,shadowMap=renderer.shadowMap;
  const old=shadowMap.enabled, prior=renderer.getRenderTarget();
  const target=new T.WebGLRenderTarget(1024,576);
  const cam=new T.OrthographicCamera(-6.5,6.5,3.65625,-3.65625,.01,90);
  cam.position.set(0,11,14);
  cam.lookAt(0,.5,0);
  const results={};
  const pixel=new Uint8Array(4);
  const measure=g=>{
    renderer.info.reset();
    renderer.render(g,cam);
    renderer.readRenderTargetPixels(target,512,288,1,1,pixel);
    const {calls,triangles}=renderer.info.render;
    return {calls,triangles};
  };
  try {
    shadowMap.enabled=false;
    renderer.setRenderTarget(target);
    for (const name of ['fallback','native']) {
      const g=new T.Scene();
      g.add(arena.hemi.clone(),arena.sun.clone(),arena.rim.clone());
      const native=name==='native';
      const batches=new Map(),list=[];
      for (let i=0;i<40;i++) {
        const type=types[i%8];
        const model=native?new T.Group():arena.makeEnemy(type);
        model.position.set((i%8-3.5)*1.47,0,(Math.floor(i/8)-2)*1.42);
        model.rotation.y=.43;
        if (native) {
          if (!batches.has(type)) {
            const asset=arena.horde.assets.get(type);
            const batch=new HordeBatch(type,{...asset,geometry:asset.geometry.clone()},5);
            batches.set(type,batch);
            g.add(batch.mesh);
          }
        } else g.add(model);
        list.push({model,entity:{type,id:i+1,awake:true},batch:batches.get(type)});
      }
      for (let i=0;i<8;i++) {
        for (const b of batches.values()) b.begin();
        for (const {model,entity,batch} of list) {
          if (batch) batch.place(hordePose(model.userData,entity,true,1/60,false),model);
          else animateEnemy(model,entity,true,i/60,1/60,false);
        }
        for (const b of batches.values()) b.end();
        results[name]=measure(g);
      }
      for(const b of batches.values()){
        b.mesh.dispose(); b.geometry.dispose(); b.material.dispose(); b.depth.dispose();
      }
    }
  } finally {
    renderer.setRenderTarget(prior);
    shadowMap.enabled=old;
    target.dispose();
  }
  return results;
}

export async function stress(d) {
  const nativeFrame=window.requestAnimationFrame;
  window.requestAnimationFrame=cb=>cb.name==='frame'?0:nativeFrame(cb);
  d.actions.practice(10);
  const s=d.scene(),g=d.game;
  await Promise.all([s.horde.ready,s.heroReady,s.bossesReady]);
  if(s.horde.assets.size!==8) throw Error('asset failed');
  const result=benchmark(s);
  g.enemies.length=0;
  const cx=Math.floor(g.width/2),cz=Math.floor(g.height/2);
  g.player.x=cx;g.player.z=cz;
  for (let j=0;j<40;j++) {
    const x=cx+(j%8)-4+Number(j%8>=4),z=cz+(Math.floor(j/8)-2)*2;
    g.grid[z][x]=0;
    const type=types[(j+Math.floor(j/8)*3)%8];
    const e=g.spawnEnemy(type);
    if(!e)throw Error('missing cell');
    Object.assign(e,{x,z,awake:j>15,hitFlash:j===4?.12:0,frozen:j===27?1:0});
  }
  s.buildArena();
  for (let i=0;i<7;i++) s.update(.033);
  for (const e of g.enemies) s.objects.get(e.id).rotation.y=.41+Math.sin(e.id)*.21;
  s.update(0);d.hud.frame(0,s);
  for(const b of s.horde.batches.values()) {
    if(b.mesh.count!==5 || !b.mesh.visible) throw Error('missing instance '+b.key);
    if(!Array.from(b.poses.array).every(Number.isFinite)) throw Error('NaN '+b.key);
  }
  return result;
}

export function actions(d) {
  const s=d.scene(),g=d.game,old=g.enemies;
  g.enemies=types.map(k=>old.find(e=>e.type===k));
  const cells=[[-3,-2],[-1,-2],[1,-2],[3,-2],[-3,1],[-1,1],[1,1],[3,1]];
  for (const [i,e] of g.enemies.entries()){
    const [dx,dz]=cells[i];
    e.x=g.player.x+dx;e.z=g.player.z+dz;g.grid[e.z][e.x]=0;
    e.awake=false;e.frozen=e.hitFlash=0;
  }
  s.buildArena();s.update(.016);
  for (const e of g.enemies) {
    const local=s.objects.get(e.id);
    local.rotation.y=.49;
    if (e.type==='ember') {
      e.windup=.2;e.chargeDir=[0,1];
      e.chargeCells=[1,2,3].map(j=>({x:e.x,z:e.z+j}));
    }
    if (e.type==='oracle') e.mending=.29;
    if (e.type==='weaver') g.castAtPlayer(e);
    if (e.type==='beetle') e.frozen=1;
    if (e.type==='slime') local.userData.strike=.36;
  }
  for (const w of g.warnings) w.timer=.59;
  d.pump();s.update(.033);d.hud.frame(.033,s);
  return Object.fromEntries(g.enemies.map(e=>[e.type,s.objects.get(e.id).userData.clip]));
}

export function reset(d) {
  const s=d.scene(),g=d.game;
  g.enemies.length=0;g.warnings.length=0;
  s.update(0);
  return [...s.horde.batches.values()].every(b=>!b.mesh.visible && !b.mesh.count);
}
