// Shared by the simulation and the Chrome recording. Uses only movement,
// placing bombs and dashing. No changes to HP or the arena.
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const same=(a,b)=>a.x===b.x && a.z===b.z;
const sides=[[0,-1],[0,1],[-1,0],[1,0]];
export function pilot(g,rnd,uncertainty=.13) {
  const {boss:b,player:p,bombs,warnings}=g;
  if (!b || !g.active || p.moveCooldown>0) return;
  const w=warnings[0], mark=w?.cells.some(c=>same(p,c));
  const hits=pos=>g.blastCells({...pos,range:p.range}).some(c=>same(c,b));
  const collision=pos=>bombs.some(m=>same(m,pos));
  const casting=w || b.recovery>0 || b.cooldown>.1;
  if (hits(p) && !collision(p) && casting && !mark && !bombs.some(m=>dist(m,p)<2) &&
    !(w?.jumpTarget && w.timer<1.25) && rnd()>.08) g.plantBomb();
  const blasts=bombs.map(m=>({cells:g.blastCells(m),timer:m.fuse}));
  const risk=pos=>blasts.some(m=>m.timer<1.16&&m.cells.some(c=>same(c,pos)));
  const nearWarning=pos=>w && w.cells.some(c=>same(pos,c));
  let best=null,bestCost=Infinity;
  const todo=[{x:p.x,z:p.z,step:null,depth:0}],seen=new Set();
  for(const cur of todo) {
    const key=cur.x+cur.z*g.width;
    if (seen.has(key))continue;
    seen.add(key);
    const d=dist(cur,b);
    const cost=cur.depth*.62+Math.abs(d-2)*.45+Number(d===0)*7+Number(!hits(cur))*3.1
      +Number(risk(cur))*10 + (nearWarning(cur) && !w.perfect?12:0)
      + Number(collision(cur))*15 + Number(bombs.some(m=>dist(m,cur)<2))*.8
      + rnd()*.13;
    if(cost<bestCost) {best=cur;bestCost=cost;}
    if(cur.depth===5)continue;
    for(const [dx,dz] of sides)if(g.walkable(cur.x+dx,cur.z+dz,cur))
      todo.push({x:cur.x+dx,z:cur.z+dz,step:cur.step || [dx,dz],depth:cur.depth+1});
  }
  if (rnd()<uncertainty) return;
  if (mark && w.timer<=.43 && !p.dashCooldown && best.step) {
    p.facing=best.step;
    g.dash();
  } else if (best.step)g.move(...best.step);
}
