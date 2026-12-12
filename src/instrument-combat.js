import { carveSafeHouse, MIN_TELEGRAPH } from './boss-mechanics.js';
import { armImpact, canBreak } from './impact-moves.js';
import { SOLOS, onBeat } from './solo-score.js';

const distance = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const point = ({x,z}) => ({x,z});
const inside = (g,x,z) => x>0 && z>0 && x<g.width-1 && z<g.height-1;

// Offsets are measured along the instrument and across its edge. A sighted
// strike has a physical reach, a distinct blind spot and a recovery beat.
// The floor and the arc use the same heading, fixed at the start of the tell.
export const TECHNIQUES = {
  ruins:  { name:'DOBRE DE BRONZE', leap:'SALTO DO CAMPANÁRIO', reach:3, weight:21, limit:4,
    shape:(f,s)=>f===1 && !s || f===2 && s<=1 || f===3 && s===1 },
  forge:  { name:'CORTE DE GUITARRA', leap:'MERGULHO DE BRASA', reach:3, weight:19, limit:4,
    shape:(f,s)=>f===1 && s<=2 || f===2 && s<=1 || f===3 && !s },
  abyss:  { name:'ARCO DA HARPA', leap:'SALTO DA MARÉ', reach:3, weight:17, limit:3,
    shape:(f,s)=>f>=1 && f<=3 && s===f-1 || f===2 && !s || f===3 && !s },
  garden: { name:'TAMBOR DUPLO', leap:'BOTE DE ESPINHOS', reach:3, weight:19, limit:4,
    shape:(f,s)=>f>=1 && f<=3 && s===1 || f===2 && (s===2 || !s) },
  storm:  { name:'GIRO DOS DISCOS', leap:'SALTO VOLTAICO', reach:2, weight:16, limit:5,
    shape:(f,s)=>Math.abs(f)+s>0 && Math.abs(f)+s<=2 },
  frost:  { name:'MARTELO DE TUBOS', leap:'QUEDA DA GELEIRA', reach:3, weight:23, limit:6,
    shape:(f,s)=>f===1 && s<=1 || f===2 && s<=2 || f===3 && s%2===0 && s<=2 },
};

function facing(b,target) {
  const x=target.x-b.x,z=target.z-b.z;
  if (!x && !z) return b.facing || [0,1];
  return Math.abs(x)>Math.abs(z) ? [Math.sign(x),0] : [0,Math.sign(z)];
}

function announce(g,b,w) {
  const {cells,duration,move,name,damage,strike,pursuit}=w;
  Object.assign(b,{castTimer:duration,intent:'cast',exposed:0,retreat:0});
  g.warnings.push({ id:g.nextId++,bossId:b.id,timer:duration,source:{...point(b),tipo:'boss'},...w });
  g.emit('warning',{id:b.id,x:b.x,z:b.z,cells,duration,move,name,phase:b.phase,damage,strike,pursuit});
}

// A block may fracture without putting the tile behind it into the damage
// mask. Columns stop at the first obstacle and never wrap across the rim.
export function instrumentPattern(g,b,target) {
  const world=g.biome.id, tech=TECHNIQUES[world];
  const [dx,dz]=facing(b,target);
  const cells=[], cracks=[];
  const strike={world,dx,dz,from:point(b),target:point(target)};
  const add=(f,s,marked=true)=>{
    const x=b.x+dx*f-dz*s,z=b.z+dz*f+dx*s;
    if (!inside(g,x,z) || g.isVoid(x,z)) return false;
    const tile=g.tile(x,z);
    if (tile===0 && marked) cells.push({x,z});
    else if (canBreak(g,x,z) && cracks.length<tech.limit) cracks.push({x,z,tile});
    return !tile;
  };
  if (!distance(target,b)) {
    add(0,0);
  } else {
    for (const s of [0,-1,1,-2,2]) {
      if (world==='storm' && s) add(0,s);
      for (const sign of world==='storm'?[1,-1]:[1]) {
        let end=tech.reach;
        while (end && !tech.shape(end*sign,Math.abs(s))) end--;
        for (let k=1;k<=end;k++) {
          const f=k*sign;
          if (!add(f,s,tech.shape(f,Math.abs(s)))) break;
        }
      }
    }
  }
  return {cells,cracks,strike};
}

export function strikeInstrument(g,b,{wall=null,contact=false}={}) {
  if (!wall && (b.touchCooldown>0 || b.comboQueue?.length || b.castTimer || b.attackCooldown<=.3)) return false;
  const target=point(wall || g.player), dist=distance(b,target);
  const tech=TECHNIQUES[g.biome.id];
  if (dist>tech.reach) return false;
  const {strike,cracks,cells:proposed}=instrumentPattern(g,b,target);
  if (wall) {
    if (!canBreak(g,target.x,target.z)) return false;
    if (!cracks.some(c=>!distance(c,wall))) cracks.unshift({...target,tile:g.tile(target.x,target.z)});
    cracks.length=Math.min(cracks.length,tech.limit);
  }
  if (!wall && !proposed.some(c=>!distance(c,target))) {
    if (!contact) return false;
    proposed.unshift(target);
  }
  const beat=60/SOLOS[g.biome.id].bpm;
  const minimum=MIN_TELEGRAPH+(g.round<=3 ? .35 : .1);
  const duration=onBeat(g.biome.id,b.musicTime,wall ? 1.2 : Math.max(minimum,beat*3));
  // A breach threatens only the obstacle. The cracks mark collateral damage
  // to scenery, never extra damage to Spark or to the cache.
  const cells=wall?[target]:carveSafeHouse(g,proposed,duration);
  if (!cells.length) return false;
  b.castTarget={x:b.x+strike.dx,z:b.z+strike.dz};
  b.touchCooldown=wall?1.85:5.6;
  b.lastStrikeIndex=b.attackIndex;
  announce(g,b,{cells,cracks,strike,duration,breach:!!wall,origin:target,
    damage:wall?18:dist===0?24:tech.weight,move:wall?'breach':'touch',name:tech.name});
  return true;
}

// Measure the player's own displacement, not an increase in distance caused
// by the guardian's retreat, a knockback or a teleport. A dash counts too.
export function trackEscape(g,b,dt) {
  const chase=b.chase;
  if (!chase) {
    b.chase={...point(g.player),run:0,far:0,sample:.15};
    return;
  }
  const dist=distance(b,g.player);
  chase.far=dist>=7 ? chase.far+dt : Math.max(0,chase.far-2*dt);
  chase.run=Math.max(0,chase.run-dt*.74);
  if ((chase.sample-=dt)>0) return;
  chase.sample=.15;
  chase.run=Math.min(5,Math.max(0,chase.run+dist-distance(b,chase)));
  Object.assign(chase,point(g.player));
}

export function pursuitPattern(g,center) {
  const cells=[center];
  for (const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    const x=center.x+dx,z=center.z+dz;
    if (inside(g,x,z) && !g.tile(x,z)) cells.push({x,z});
  }
  return cells;
}

export function pursue(g,b) {
  const d=distance(b,g.player), chase=b.chase;
  if (!chase || b.pursuitCooldown>0 || b.comboQueue?.length || b.castTimer ||
      b.attackCooldown<=.34 || d<5 || (chase.run<1.45 && (!b.attackIndex || chase.far<3.2))) return false;
  const world=g.biome.id, tech=TECHNIQUES[world];
  const reach=g.difficulty==='hard'?8:7;
  // The snapshot is final. No mid-flight steering, void, sealed cache,
  // occupied landing or hidden damage beyond the displayed cells.
  const targets=[];
  for (let i=-reach;i<=reach;i++) for (let j=-reach;j<=reach;j++) {
    const x=b.x+i,z=b.z+j, dist=Math.abs(i)+Math.abs(j);
    if (dist<3 || dist>reach || !inside(g,x,z) || !g.walkable(x,z) ||
        g.occupied(x,z,b) || g.harmful(x,z) || distance({x,z},g.player)>d-3) continue;
    targets.push({x,z});
  }
  const center=targets.sort((a,c)=>distance(a,g.player)-distance(c,g.player)||distance(b,a)-distance(b,c))[0];
  if (!center) return false;
  const duration=onBeat(world,b.musicTime,Math.max(1.4+(g.round<=3 ? .32 : .05),60/SOLOS[world].bpm*3.5));
  const cells=pursuitPattern(g,center);
  const w={duration,origin:point(g.player),move:'pursuit',name:tech.leap,pursuit:true,
    cells:carveSafeHouse(g,cells,duration),damage:18+g.stage.worldIndex};
  if (w.cells.length<2 || !w.cells.includes(center)) return false;
  armImpact(g,b,w,{jump:true,landing:center});
  if (!w.slam) return false;
  // Leave a true reaction beat before the flight, even for Fulgra's fast arc.
  w.slam.flight=Math.min(duration*.61,w.slam.flight+.17);
  b.pursuitCooldown=g.difficulty==='hard'?7.4:g.difficulty==='medium'?8.6:9.8;
  chase.run=chase.far=0;
  announce(g,b,w);
  return true;
}
