// Duel arenas shed pieces only at the outside of the island. The camera,
// grid coordinates and map dimensions never change. The void counts as solid
// to movement and flames, but it cannot be destroyed by the next arena rite.
const sides = [[1,0],[-1,0],[0,1],[0,-1]];
const index = (g,x,z) => z*g.width+x;

export function crackRim(g,phase) {
  if (g.stage.kind !== 'duel' || !g.boss || phase < 2) return;
  const cells = [], w=g.width-1, h=g.height-1;
  for(let z=0;z<=h;z++) for(let x=0;x<=w;x++) {
    const rx=Math.min(x,w-x), rz=Math.min(z,h-z), edge=Math.min(rx,rz);
    if (g.isVoid(x,z) || edge > 2 || (z===0 && Math.abs(x-w/2)<=2)) continue;
    // Towers stay moored to the ledges. The first fault breaks the corners;
    // the second eats the flanks and leaves alternating headlands.
    if (rx===0 && Math.abs(rz-1.5)<1) continue;
    const cut = phase===2
      ? rx+rz<=4 || (!edge && Math.max(rx,rz)<=5)
      : rx+rz<=7 || (edge<=1 && (x+z+g.stage.worldIndex)%5!==2);
    if (cut) cells.push({x,z,edge});
  }
  if (!cells.length) return;
  const duration = 1.35;
  cells.sort((a,b)=>a.edge-b.edge || (a.x+a.z)-(b.x+b.z));
  g.fracture = {cells, phase, duration, timer:duration};
  g.emit('rimCrack', {cells,phase,duration,color:g.biome.color});
}

// All neighbours that were connected via this cell must stay connected.
// Check both the current walkable maze and the one after opening the crates.
function bypass(g,x,z,crates) {
  const open = (a,b) => g.tile(a,b)===0 || (crates && g.tile(a,b)===2);
  const around = sides.map(([dx,dz])=>[x+dx,z+dz]).filter(([a,b])=>open(a,b));
  if (around.length < 2) return true;
  const seen = new Set([index(g,x,z),index(g,...around[0])]), queue = [around[0]];
  const missing = new Set(around.slice(1).map(([a,b])=>index(g,a,b)));
  for (const [a,b] of queue) for (const [dx,dz] of sides) {
    const u=a+dx,v=b+dz,n=index(g,u,v);
    if (seen.has(n) || !open(u,v)) continue;
    seen.add(n); missing.delete(n);
    if (!missing.size) return true;
    queue.push([u,v]);
  }
  return false;
}

export function settleRim(g,dt) {
  const pending = g.fracture;
  if (!pending || !g.boss || !g.active || (pending.timer-=dt)>0) return;
  g.fracture=null;
  // Recheck at the instant of separation. Running onto a crack cancels it.
  const keep = new Set();
  const protect = (c,n=0) => {
    if (!c) return;
    for(let z=c.z-n;z<=c.z+n;z++) for(let x=c.x-n;x<=c.x+n;x++)
      if (x>=0 && z>=0 && x<g.width && z<g.height) keep.add(index(g,x,z));
  };
  protect(g.player, g.warnings.some(w=>w.damage!==0) ? 6 : 3);
  protect(g.cacheCell,1); protect(g.boss,1);
  for(const entity of [...g.pickups,...g.bombs,...g.enemies,...g.anchors]) protect(entity);
  for(const warning of [...g.warnings,...g.echoes,...g.flames]) {
    for(const c of warning.cells) protect(c);
    for(const c of warning.cracks || []) protect(c);
  }
  for(const region of g.hazardDirector?.regioes || []) for(const c of region.cells) protect(c,1);
  const cells=[];
  for (const {x,z,edge} of pending.cells) {
    const key=index(g,x,z);
    if (edge) {
      if (keep.has(key) || g.harmful(x,z)) continue;
      if (!sides.some(([dx,dz])=>g.isVoid(x+dx,z+dz))) continue;
      if (g.tile(x,z)===0 && !bypass(g,x,z,false)) continue;
      if (g.tile(x,z)!==1 && !bypass(g,x,z,true)) continue;
    }
    const tile=g.tile(x,z);
    if (tile===2) g.cratesTotal = Math.max(g.cratesBroken, g.cratesTotal-1);
    g.grid[z][x]=1; g.fallen.add(key); cells.push({x,z,tile,edge});
  }
  if (cells.length) g.emit('rimFall',{cells,phase:pending.phase,color:g.biome.color});
}
