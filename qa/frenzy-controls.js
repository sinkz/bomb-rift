// Shared by the CLI smoke tests and the in-game rehearsal recordings.
const dirs=[[1,0],[0,-1],[-1,0],[0,1]];
const d=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const inCells=(set,c)=>set.some(p=>d(p,c)===0);

export function decide(g) {
  const p=g.player;
  const paths=[{point:p,dir:null}];
  for (const dir of dirs) {
    const [dx,dz]=dir, trail=[p];
    for(let i=1;i<=3;i++) {
      const at={x:p.x+dx*i,z:p.z+dz*i};
      if(!g.walkable(at.x,at.z,p))break;
      trail.push(at);
    }
    if(trail.length<2)continue;
    if(!p.moveCooldown)paths.push({point:trail[1],dir});
    if(!p.dashCooldown)paths.push({point:trail.at(-1),dir,dash:true,trail});
  }
  const center={x:Math.floor(g.width/2),z:Math.floor(g.height/2)};
  for(const option of paths) {
    const {point,dir,trail,dash}=option;
    let score=-.66*d(point,center) - (dash ? 4 : dir ? .2 : 0);
    for (const w of g.warnings) {
      const near=w.timer<.6;
      const reflect=dash && w.timer<.33 && !w.perfect && w.damage!==0 && w.effect!=='snare' && trail.some(at=>inCells(w.cells,at));
      if(reflect) score+=17;
      if(inCells(w.cells,point)) score-=near?23:w.timer<1?3:1;
    }
    if(g.flames.some(f=>inCells(f.cells,point)))score-=26;
    for(const e of g.enemies) {
      const gap=d(e,point);
      if(gap<4)score-=gap===0?18:gap===1?5:gap===2?2:.5;
      if(e.windup>0 && inCells(e.chargeCells,point))score-=12;
    }
    option.score=score;
  }
  const best=paths.sort((a,b)=>b.score-a.score)[0];
  if(best.dash){p.facing=best.dir;g.dash();}
  else if(best.dir)g.move(...best.dir);
}
