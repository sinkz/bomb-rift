import { arenaRiteCells, carveSafeHouse, resolveArenaRite } from './boss-mechanics.js';
import { canBreak, breakBarriers } from './impact-moves.js';
import { SOLOS, barTime } from './solo-score.js';

const copy = ({x,z})=>({x,z});

// Rings leave the foot of the stage, then the last two downbeats lock onto
// separate snapshots of Spark. The red squares are the only damage mask.
function plays(world,bar,i,j) {
  const a=Math.abs(i), b=Math.abs(j);
  if (bar<2) {
    const r=bar?4:2;
    if (world==='ruins') return Math.max(a,b)===r && (a!==b || !bar);
    if (world==='storm') return (a===r && b<=r || b===r && a<=r) && (i+j)%2===0;
    if (world==='abyss') return a+b===r;
    if (world==='garden') return Math.round(Math.hypot(a,b))===r && (!bar || a!==b);
    if (world==='frost') return Math.max(a,b)===r && (!a || !b || a===b || bar && (a===2 || b===2));
    return Math.round(Math.hypot(a,b))===r;
  }
  if (!a && !b) return true;
  const last=bar===3;
  switch (world) {
    case 'ruins': return (!a || !b) && a+b<=(last?3:2);
    case 'forge': return last ? a+b<=1 || a===2 && b===2 : a+b<=1;
    case 'abyss': return last ? !a || !b : a===b;
    case 'garden': return Math.max(a,b)===(last?2:1) && (!last || a!==b);
    case 'storm': return last ? b===0 || a===1 && b===1 : !a || !b && a===1;
    case 'frost': return a===b || last && a+b===1;
  }
  return false;
}

export function soloPattern(game,world,bar,center) {
  const cells=[],cracks=[];
  for (let dz=-4;dz<=4;dz++) for (let dx=-4;dx<=4;dx++) {
    if (!plays(world,bar,dx,dz)) continue;
    const x=center.x+dx,z=center.z+dz;
    if (x<1 || z<1 || x>=game.width-1 || z>=game.height-1) continue;
    const tile=game.tile(x,z);
    if (!tile) cells.push({x,z});
    else if (canBreak(game,x,z)) cracks.push({x,z,tile});
  }
  // In a dense maze a single bass hit must not wipe the whole board.
  return { cells, cracks:cracks.slice(0,bar<2?7:4) };
}

function queueBar(game,solo,drift=0,opening=null) {
  const b=game.boss;
  const {world,bar}=solo;
  const origin=copy(bar<2?b:game.player);
  const duration=barTime(world);
  const {cells,cracks}=soloPattern(game,world,bar,origin);
  if (opening) for (const {x,z} of opening) {
    if (canBreak(game,x,z) && !cracks.some(c=>c.x===x && c.z===z))
      cracks.push({x,z,tile:game.tile(x,z)});
  }
  // Absorb the sub-frame remainder from the preceding downbeat without
  // carrying a long frame into a new warning's reaction budget.
  const timer=duration+Math.max(-1/60,Math.min(0,drift));
  const marked=carveSafeHouse(game,cells,timer);
  const w={
    id:game.nextId++,bossId:b.id,move:'solo',name:SOLOS[world].name,solo,
    cells:marked,cracks,opening,origin,source:{...copy(b),tipo:'boss'},timer,duration,
    damage:marked.length?14+game.stage.worldIndex:0,
  };
  Object.assign(b,{intent:'cast',castTimer:timer,castTarget:origin,exposed:0,recovery:0,retreat:0});
  game.warnings.push(w);
  game.emit('warning',{id:b.id,cells:marked,duration,move:w.move,name:w.name,damage:w.damage,solo});
}

export function startSolo(game,entrance=false) {
  const b=game.boss;
  if (!game.active || !b || b.stagger || b.frozen || b.entranceTimer || b.castTimer ||
      b.comboQueue.length || game.warnings.some(w=>w.bossId===b.id)) return false;
  const world=game.biome.id;
  b.nextSolo=b.attackIndex+4;
  game.player.dashCooldown=0;
  const id=game.nextId++;
  // This downbeat is also the origin for the stage's answering melody.
  b.musicTime=0;
  b.passage=id;
  game.emit('soloStart',{id:b.id,world,...copy(b),name:SOLOS[world].name,color:game.biome.color});
  // The opening downbeat replaces the harmless entrance rite. Preserve its
  // escape corridor and anchors, but never turn them into extra damage.
  const opening=entrance?arenaRiteCells(game,true):null;
  if (entrance) b.attackCooldown=.45;
  queueBar(game,{id,world,bar:0,echoes:0},0,opening);
  return true;
}

export function soloDue(game,b) {
  if (b.phase>=3 || b.comboQueue.length) return false;
  // A chase and regular training teach the leap before the solo.
  return b.nextSolo!=null ? b.attackIndex>=b.nextSolo :
    game.soloPractice || b.attackIndex>0 || b.phase===2;
}

export function resolveSoloBar(game,w) {
  const b=game.boss, {solo,origin}=w;
  const echoes=solo.echoes+Number(!!w.perfect), reflected=echoes>=2;
  breakBarriers(game,w.cracks);
  if (w.opening) resolveArenaRite(game,{rite:solo.world,cells:w.opening,openOnly:true,solo:true});
  game.emit('soloImpact',{id:b.id,...copy(b),world:solo.world,bar:solo.bar,origin,
    cells:w.cells,echoes,reflected,perfect:!!w.perfect,player:copy(game.player)});
  if (reflected) {
    Object.assign(b,{castTimer:0,stagger:2,intent:'stagger',cooldown:.5,attackCooldown:1.2});
    game.emit('bossStagger',{id:b.id,x:b.x,z:b.z,parry:true,solo:true});
    w.cells=[];
  } else if (solo.bar===3) {
    Object.assign(b,{castTimer:0,recovery:2,exposed:1,cooldown:2,intent:'recover',soloRecovery:true});
  } else {
    queueBar(game,{...solo,bar:solo.bar+1,echoes},w.timer);
  }
}
