import { CHAMPIONS } from './champions.js';

const axes = [[1,0], [-1,0], [0,1], [0,-1]];
const same = (a,b) => a?.x === b.x && a?.z === b.z;
const distance = (a,b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
const inside = (g,x,z) => x > 0 && z > 0 && x < g.width-1 && z < g.height-1;
const point = ({x,z}) => ({x,z});

// Fuse and landing are resolved on the same fixed clock, bombs first. A
// short chain can spoil a long fuse. Echoes and hot ground cannot ignite it.
export function leapCounter(game,w) {
  if (!w?.slam?.jump) return null;
  const to=w.slam.to, p=game.player;
  const bomb=game.bombs.find(b=>same(b,to));
  const burnsEarly=(t=Infinity)=>{
    if (t<=w.timer) return true;
    if (t>w.timer+1/60) return false;
    // Only ambiguous within one tick. Reproduce Game.tick's subtractions
    // here: rounding seconds * 60 can be off by a frame at the boundary.
    for (let left=w.timer;left>0;left-=1/60) t-=1/60;
    return t<=0;
  };
  const early = bomb && burnsEarly(bomb.fuse)
    || game.bombs.some(b=>burnsEarly(b.fuse)) && burnsEarly(game.dangerMap({bombsOnly:true}).get(`${to.x},${to.z}`));
  if (early) return 'short';
  if (bomb) return 'armed';
  if (game.bombs.length>=p.capacity) return 'full';
  if (!same(p,to)) return 'away';
  return burnsEarly(p.fuse) ? 'wait' : 'ready';
}

// Keep every attack's established silhouette. The physical technique is part
// of a particular attack, so it is learnable instead of another random roll.
const vaults = {
  ruins:  { move:'toque', kind:'bell', lift:3.1, time:.67 },
  forge:  { move:'fornalha', kind:'meteor', lift:3.8, time:.62 },
  abyss:  { move:'fenda', kind:'tide', lift:2.4, time:.73 },
  garden: { move:'raizes', kind:'roots', lift:1.8, time:.62 },
  storm:  { move:'circuito', kind:'bolt', lift:2.1, time:.45 },
  frost:  { move:'lancas', kind:'glacier', lift:3.5, time:.66 },
};

export function vaultMove(world) { return vaults[world]?.move; }

export function championPattern(g, center) {
  const cells = [];
  const world = g.biome.id;
  for (let dz=-3;dz<=3;dz++) for (let dx=-3;dx<=3;dx++) {
    const r = Math.max(Math.abs(dx), Math.abs(dz));
    const x=center.x+dx, z=center.z+dz;
    if (!inside(g,x,z) || g.tile(x,z) !== 0) continue;
    const marked = world === 'forge' ? !dz || !dx && r===1
      : world === 'abyss' ? Math.abs(dx) === Math.abs(dz)
      : world === 'garden' ? r===2
      : world === 'storm' ? !dx || !dz && r===1
      : world === 'frost' ? r===2 && (!dx || !dz || Math.abs(dx)===Math.abs(dz)) || r===1 && (!dx || !dz)
      : r<=2 && (!dx || !dz);
    if (marked || !r) cells.push({x,z});
  }
  return { cells, name: CHAMPIONS[world].strike };
}

// Tile 1 also means an already missing fragment of the island. Never rebuild
// the void, consume a relic cache or give player XP/loot for monster damage.
export function canBreak(g,x,z) {
  return inside(g,x,z) && g.tile(x,z) > 0 && !same(g.cacheCell,{x,z}) && !g.isVoid(x,z);
}
export function breakBarriers(g,cells) {
  const rubble = [];
  for (const {x,z} of cells) {
    if (!canBreak(g,x,z)) continue;
    const tile=g.tile(x,z);
    if (tile === 2) g.cratesTotal = Math.max(g.cratesBroken,g.cratesTotal-1);
    g.grid[z][x]=0;
    g.emit('clear',{ x,z });
    rubble.push({ x,z,tile });
  }
  if (rubble.length) g.emit('barriersBroken',{ cells:rubble, color:g.biome.color });
  return rubble;
}

// Only block faces adjacent to the warned strike can break. They are signalled
// separately. A newly open tile never becomes an extra damage tile on impact.
export function armImpact(g, caster, w, { jump = false, hammer = false, landing = null } = {}) {
  const style = vaults[g.biome.id];
  const vault = jump || w.move === style.move;
  if (!vault && !hammer && !w.signature) return;
  let center = point(caster);
  if (vault) {
    const candidates = w.cells.filter(c => !g.tile(c.x,c.z) && !g.occupied(c.x,c.z,caster) && !g.harmful(c.x,c.z));
    const target = landing ? candidates.find(c=>same(c,landing))
      : candidates.sort((a,b) => distance(a,g.player)-distance(b,g.player))[0];
    if (!target) return;
    center = point(target);
    w.landing = center;
    caster.castTarget = point(center);
  } else if (hammer) center=point(landing || g.player);
  w.slam = {
    from:point(caster), to:center, kind:style.kind, jump:vault,
    flight:Math.min(w.duration*.6,style.time), height:style.lift * (caster.champion ? .86 : 1),
  };
  const limit = w.signature ? 8 : caster.champion ? 3 : 5;
  const cracks = [];
  for (const c of [...w.cells].sort((a,b)=>distance(a,center)-distance(b,center))) {
    for (const [dx,dz] of axes) {
      const x=c.x+dx, z=c.z+dz;
      if (canBreak(g,x,z) && !cracks.some(k=>k.x===x && k.z===z)) cracks.push({x,z,tile:g.tile(x,z)});
    }
  }
  w.cracks = cracks.slice(0,limit);
}

// Impact, movement and the parry are resolved on one simulation tick. Until
// then the original tile can still be hit. The leap never grants immunity.
export function landImpact(g,caster,w) {
  const { from, to, jump, kind } = w.slam;
  const armed = jump && g.bombs.some(b => same(b,to));
  if (jump) {
    const free = c => !same(c,g.player) && !g.harmful(c.x,c.z) && g.walkable(c.x,c.z) && !g.occupied(c.x,c.z,caster);
    // On a counter, recoil toward takeoff along the bomb's cross. Diagonal
    // and ring attacks should not let a stunned rival escape the payoff.
    // No unmarked tile ever takes damage from a landing.
    const rebound = armed && axes.map(([dx,dz])=>({x:to.x+dx,z:to.z+dz}))
      .filter(free).sort((a,b)=>distance(a,from)-distance(b,from))[0];
    const dest = rebound || w.cells.filter(free).sort((a,b)=>distance(a,to)-distance(b,to))[0];
    if (dest) Object.assign(caster,point(dest));
    caster.touchCooldown = Math.max(caster.touchCooldown || 0, 2.3);
    caster.cooldown = Math.max(caster.cooldown,1.18);
  }
  if (armed) {
    caster.stagger = 2; caster.recovery = 0; caster.exposed = 0;
    caster.intent = 'stagger'; caster.comboQueue=[]; caster.retreat=0;
    w.cells = [];
    g.player.dashCooldown = 0;
  } else {
    breakBarriers(g,w.cracks);
    if (jump) {
      caster.recovery = Math.max(1.24,caster.recovery);
      caster.exposed = Math.max(1,caster.exposed);
    }
  }
  g.emit('slamLanded',{id:caster.id, ...point(caster), from, target:to, kind, jump, parry:armed,
    champion:!!caster.champion, response:!!w.response, musicTime:caster.musicTime,
    color:g.biome.color, cells:w.cells});
  return armed;
}
