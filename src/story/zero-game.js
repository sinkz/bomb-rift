import { Game, seededRandom } from '../game.js';
import { stageFor } from '../campaign.js';
import { skillById } from '../skills.js';
import { carveSafeHouse } from '../boss-mechanics.js';
import { breakBarriers } from '../impact-moves.js';
import { crackRim } from '../fracture.js';
import { local as L } from './assets.js';
import { savedBuild } from './memory.js';
import { BEAT } from './score.js';

const gridSteps=[[1,0],[-1,0],[0,1],[0,-1]];
const point=({x,z})=>({x,z});
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
const position=(x,z)=>x+z*32;
const at=(a,b)=>a.x===b.x && a.z===b.z;
const diagonal=(a,b)=>a.x!==b.x && a.z!==b.z;
const flankDistance=g=>g.skillLevels.shrapnel ? 3 : 2;
const safeFlank=(g,a,b)=>diagonal(a,b) && distance(a,b)===flankDistance(g);
const acts=[['O reflexo','The reflection'],['A ruptura','The rupture'],['Contratempo','Offbeat']];
const score=[
  ['Dobre dos sinos','Knell'],['Acorde partido','Broken chord'],['Cordas do tempo','Time strings'],
  ['Tambor do retorno','Returning drum'],['Disco reverso','Reverse spin'],['Órgão do fim','Final organ'],
];
const echoFamilies={
  power:0, range:0, capacity:1, fuse:1, chain:2, magnet:2, alchemy:2, speed:3, dash:3,
  afterglow:3, shrapnel:4, vampire:4, frost:5, health:5, ward:5,
};
const defaultBuild={range:2,dash:2,power:1};

export function echoesFor(levels) {
  const build=savedBuild(levels);
  const entries=Object.entries(Object.keys(build).length?build:defaultBuild);
  // Highest investments first, never a consumable like heal.
  return entries.sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,level])=>({id,level,family:echoFamilies[id]}));
}

function mirroredStage() {
  // This stage has its own rules, palette and arena. It reuses the frost
  // architecture and the normal grid camera, never a nineteenth ranked ID.
  const original=stageFor(18);
  const name=L('Refúgio Invertido','Inverted Refuge');
  return {...original, name,width:15,height:13,musicKey:'song',reward:0,
    world:{...original.world,name,guardian:'zero',boss:L('FAÍSCA ZERO','SPARK ZERO'),
      title:L('O primeiro sobrevivente','The first survivor'),
      color:'#ff79cc',floor:'#27244a',wall:'#443364',crystal:'#ed72ff'}};
}

// During wind-up, lock every cell to the grid. During pursuit, take a real
// shortest path. A planted bomb can cut him off and buy a few extra beats.
function pursuit(g,b,p,flank) {
  const seen=new Set([position(b.x,b.z)]),q=[point(b)];
  let nearest=null,best=distance(b,p);
  for(const node of q) {
    if (flank ? safeFlank(g,node,p) : distance(node,p)<=2) return node.first;
    for(const [dx,dz] of gridSteps) {
      const x=node.x+dx,z=node.z+dz,k=position(x,z);
      if (seen.has(k) || !g.walkable(x,z) || g.isVoid(x,z) || x===p.x && z===p.z)continue;
      seen.add(k);
      const n={x,z,first:node.first||{x,z}};
      q.push(n);
      const d=distance(n,p);
      if(d<best){best=d;nearest=n.first;}
    }
  }
  return nearest;
}

// Announce the landing in advance. Prefer the side of the target, so a
// stationary player doesn't see the leaping boss snap back to the takeoff.
function landing(g,origin,from) {
  const options=[[1,1],[-1,-1],[-1,1],[1,-1],...gridSteps];
  if (g.skillLevels.shrapnel) for(const s of [-1,1])for(const t of [-1,1])
    options.push([2*s,t],[s,2*t]);
  return options.map(([x,z])=>({x:origin.x+x,z:origin.z+z}))
    .filter(c=>!at(c,g.player) && !g.isVoid(c.x,c.z) && g.walkable(c.x,c.z))
    .sort((a,b)=>Number(safeFlank(g,b,g.player))-Number(safeFlank(g,a,g.player)) || distance(a,from)-distance(b,from))[0];
}

function shape(n,dx,dz,side,phase,range=4) {
  const x=Math.abs(dx),z=Math.abs(dz),r=Math.max(x,z);
  switch(n) {
    case 0: return (x===0 || z===0) && r<=range;                      // bell
    case 1: return (side?x:z)===0 || (side?x:z)===3 && r<=5;         // strings
    case 2: return (dx+dz)%4===0 || (phase>1 && dx===dz && r<4);     // harp
    case 3: return x+z<=1 || (x+z===4 && phase>1);                   // kick
    case 4: return x===z && r<=5 || (r===2 && phase>1);               // disc
    case 5: return (side?dx:dz)%4===0 || r===0;                       // pipes
    default:return false;
  }
}
function echoShape(id,level,x,z,sx,sz,range) {
  const r=Math.max(Math.abs(x),Math.abs(z));
  switch(id){
    case 'range': return shape(0,x,z,0,1,range);
    case 'power': return Math.abs(x)+Math.abs(z)<=(level>2?2:1);
    case 'capacity':return shape(0,x,z,0,1,2)||shape(0,sx,sz,0,1,2);
    case 'fuse':return r===0 || r===2 && x*z===0;
    case 'magnet':case 'alchemy':return r===0 || r===2;
    case 'chain':return x===z || sx===-sz;
    case 'dash':case 'speed':return z===0 || sz===0;
    case 'afterglow':return x===0 || Math.abs(sx)+Math.abs(sz)<=1;
    case 'shrapnel':return Math.abs(x)===Math.abs(z) && r<=level+1;
    case 'vampire':return Math.abs(x)+Math.abs(z)<=1 || r===3;
    case 'health':case 'ward':return r<=1;
    case 'frost':return x===0 || z===0 && r<3;
    default:return false;
  }
}

export function castZero(game) {
  const b=game.boss, p=point(game.player), index=b.attackIndex++;
  const copy=index%3===1;
  const skill=game.imprints[Math.floor(index/3)%game.imprints.length];
  const motif=copy ? skill.family : (index-Math.floor((index+1)/3))%6;
  const memory=game.lastPlant || game.lastDash || p;
  const mirror={x:game.width-1-memory.x,z:game.height-1-memory.z};
  const side=(index+b.phase)%2;
  const leap=!copy && (motif===3 || distance(b,p)>6);
  const marked=[],cracks=[];
  const encore=game.encore;
  const duration=(encore ? 2.5 : 3)*BEAT - (copy && skill.id==='fuse'?.2:0);
  for(let z=1;z<game.height-1;z++)for(let x=1;x<game.width-1;x++){
    if (game.isVoid(x,z))continue;
    const dx=x-p.x,dz=z-p.z,sx=x-mirror.x,sz=z-mirror.z;
    const targeted=copy ? echoShape(skill.id,skill.level,dx,dz,sx,sz,game.player.range)
      : shape(motif,dx,dz,side,b.phase);
    const mirrored=(encore || b.phase>=2) && shape(0,sx,sz,side,1,encore?4:2);
    const combo=(encore && b.phase>=2 || b.phase===3) && shape((motif+3)%6,x-b.x,z-b.z,!side,1,3);
    if(!targeted && !combo && !mirrored) continue;
    if(game.tile(x,z))cracks.push({x,z});
    else marked.push({x,z});
  }
  // Never trap an immobile player between a mark and a disappearing ledge.
  const cells=carveSafeHouse(game,marked,duration);
  const name=copy?skillById(skill.id).name:L(...score[motif]);
  const mark={id:game.nextId++,bossId:b.id,cells,cracks,origin:p,source:{...point(b),tipo:'boss'},
    duration,timer:duration,motif,move:'mirror',name,damage:(encore?27:21)+2*b.phase,
    signature:true,mirror,mirrorSkill:copy?skill.id:null,jumpTarget:leap?landing(game,p,b):null};
  b.castTarget=p;b.castTimer=duration;b.motif=motif;b.intent=copy?'echo':'cast';
  b.facing=[p.x-b.x,p.z-b.z];
  game.warnings.push(mark);
  game.emit('warning',{id:b.id,name,cells,move:mark.move,signature:true,duration,phase:b.phase});
  game.emit('mirrorMark',{...point(b),motif,mirrorSkill:mark.mirrorSkill,target:mirror,duration});
  return mark;
}

function impact(g,w) {
  const b=g.boss,p=g.player;
  b.castTimer=0;
  b.recovery=(g.encore ? 2.65 : 3.7)*BEAT;
  b.intent='open';
  if(w.jumpTarget) {
    const target=w.jumpTarget;
    const to=!g.isVoid(target.x,target.z) && g.walkable(target.x,target.z) && !at(p,target)
      ? target : landing(g,target,b);
    if(to){
      const from=point(b);
      b.x=to.x;b.z=to.z;
      g.emit('mirrorLand',{...to,from});
    }
  }
  breakBarriers(g,w.cracks);
  const flame={id:g.nextId++,cells:w.cells,origin:w.source,hit:new Set(),enemy:true,motif:w.motif,
    damage:w.damage,life:.49,move:w.move,name:w.name,fire:'spectral'};
  const hp=p.hp;
  g.flames.push(flame);
  g.applyFlame(flame);
  if (p.hp<hp && g.active) {
    if (w.mirrorSkill==='frost') p.slow=1.2;
    if (w.mirrorSkill==='vampire') b.hp=Math.min(b.maxHp,b.hp+3);
  }
  // A perfect dash plays the note back at Zero. End even a flawless dodge
  // with an opening, so both movement and a well-placed bomb are useful.
  if (g.active && w.perfect) {
    g.emit('echoReturn',{...point(b),from:point(p),motif:w.motif});
    g.damageEnemy(b,3);
  }
  if(!g.active)return;
  g.emit('bossImpact',{...point(b),id:b.id,color:g.biome.color,cells:w.cells,move:w.move,signature:true,
    damage:w.damage,motif:w.motif,time:g.totalTime});
  g.emit('enemyExplosion',{...w.origin,cells:w.cells,source:w.source,move:w.move,motif:w.motif});
}

export class ZeroGame extends Game {
  constructor(campaign,memory,encore=false) {
    super({random:seededRandom(70817),meta:structuredClone(campaign.meta)});
    this.zero=true;
    this.practice=true;
    this.encore=encore;
    this.round=18;
    this.voice=memory.state.voice || 'lume';
    this.imprints=echoesFor(memory.state.build);
    this.assist=encore?0:Math.min(3,memory.state.retries?.normal.streak||0);
    this.upgradeReturn='boss';
    for (const skill of this.imprints) for(let i=0;i<skill.level;i++) {
      this.phase='upgrade';this.offers=[skillById(skill.id)];
      this.chooseSkill(skill.id);
    }
    this.offers=[];
    this.phase='boss';
    this.frenzyPlayed=true;
    this.elapsed=120;
    this.spawnClock=Infinity;
    this.hazardClock=Infinity;
    this.cacheCell=null;
    const p=this.player;
    p.x=7;p.z=9;p.facing=[0,-1];
    p.range=Math.max(3,p.range);p.capacity=Math.max(3,p.capacity);
    p.damage=Math.max(5,p.damage+2);p.fuse=Math.min(1.5,p.fuse);
    p.step=Math.min(.164,p.step);p.dashMax=Math.min(2.58,p.dashMax);
    p.hp=p.maxHp+=15*this.assist;
    p.invincible=1.5;
    if (this.assist || this.voice==='lume')p.ward=1;
    const hp=(encore?21:16)*p.damage+12;
    this.boss={id:this.nextId++,type:'boss',variant:'zero',name:this.biome.boss,x:7,z:3,
      hp,maxHp:hp,hitFlash:0,phase:1,enraged:false,attackIndex:0,stagger:0,frozen:0,
      castTimer:0,attackCooldown:0,recovery:0,exposed:0,slow:0,entry:1.3,
      musicTime:0,cooldown:.9,intent:'spawn',facing:[0,1],motif:0,comboQueue:[]};
    this.nextCast=4;this.nextWard=16;
    this.events=[];
    this.emit('arena');this.emit('start');this.emit('boss');
    this.emit('mirrorStart',{skills:this.imprints,assist:this.assist});
  }
  get stage(){return this.mirrorStage ||= mirroredStage();}
  localize() {
    this.mirrorStage=mirroredStage();
    if (this.boss) this.boss.name=this.biome.boss;
    for (const w of this.warnings)
      w.name=w.mirrorSkill?skillById(w.mirrorSkill).name:L(...score[w.motif]);
  }
  get arrangement(){
    const w=this.warnings[0];
    return {mode:this.phase==='boss'?'zero':'hold',time:this.totalTime,act:this.boss?.phase||1,seals:[],
      solo:w && {motif:w.motif,start:this.totalTime+w.timer-w.duration}};
  }
  get act(){return L(...acts[(this.boss?.phase||1)-1]);}
  generateArena() {
    this.grid=Array.from({length:this.height},(_,z)=>Array.from({length:this.width},(_,x)=>
      +(x===0 || z===0 || z===this.height-1 || x===this.width-1 ||
        ([3,11].includes(x)&&[4,8].includes(z))||([5,9].includes(x)&&[2,10].includes(z)))));
    this.anchors=[];this.enemies=[];this.warnings=[];this.bombs=[];this.pickups=[];this.flames=[];
    this.cratesTotal=0;
  }
  // Override campaign director hooks, retaining the authoritative movement,
  // hit, shield, dash, chain and bomb rules in Game.tick.
  checkArenaCleared(){}
  stepHazards(){}
  openUpgrade(){return false;}
  plantBomb(){
    const done=super.plantBomb();
    if (done)this.lastPlant=point(this.player);
    return done;
  }
  dash(){
    const done=super.dash();
    if(done){this.lastDash=point(this.player);this.lastPlant=null;}
    return done;
  }
  damageEnemy(enemy,damage) {
    if (this.voice==='spark' && enemy.recovery>0)damage*=2;
    super.damageEnemy(enemy,damage);
  }
  defeatBoss() {
    const boss=this.boss;
    if(!boss || !this.active)return;
    this.boss=null;
    this.phase='intermission';
    this.warnings=[];this.bombs=[];this.flames=[];this.fracture=null;
    this.result={victory:true,stage:0,shards:0,outcome:'zero'};
    this.emit('bossDefeated',boss);
    this.emit('mirrorEnd',{won:true});
  }
  die(source=null){
    if(!this.active)return;
    this.fatalSource=source;
    this.phase='dead';this.player.hp=0;
    this.result={victory:false,stage:0,shards:0};
    this.emit('mirrorEnd',{won:false});
  }
  tickMirror(dt){
    const b=this.boss,p=this.player;
    const beat=this.totalTime/BEAT;
    b.musicTime=this.totalTime;
    for (const key of ['entry','cooldown','recovery','slow','hitFlash','stagger','frozen'])b[key]=Math.max(0,b[key]-dt);
    const phase=b.hp<=b.maxHp*.3334 ? 3 : b.hp<=b.maxHp*.6667 ? 2 : 1;
    if (phase>b.phase) {
      b.phase=phase;b.enraged=true;
      this.emit('bossPhase',{id:b.id,...point(b),phase,label:this.act,color:this.biome.color});
      this.emit('bossEnraged',b);
      crackRim(this,phase);
      p.dashCooldown=0;
      if(!this.encore) this.addPickup(b.x,b.z,'heart');
    }
    if(this.voice==='lume' && beat>=this.nextWard) {
      this.nextWard+=16;
      if(!p.ward){p.ward=1;this.emit('wardReady',point(p));}
    }
    const w=this.warnings[0];
    if(w) {
      b.castTimer=Math.max(0,w.timer-=dt);
      if(w.timer<=0) {
        this.warnings.shift();
        impact(this,w);
        if(!this.active)return;
      }
    } else if(!b.stagger && !b.frozen && !b.entry) {
      if(beat>=this.nextCast) {
        castZero(this);
        this.nextCast=Math.floor(beat)+(this.encore?6:8);
      } else if (!b.recovery) {
        b.intent='pursue';
        const flank=b.castTarget && at(b.castTarget,p);
        if (b.cooldown<=0 && (flank ? !safeFlank(this,b,p) : distance(b,p)>2)) {
          const to=pursuit(this,b,p,flank);
          if(to) {
            b.facing=[to.x-b.x,to.z-b.z];
            b.x=to.x;b.z=to.z;
            this.emit('bossStep',point(b));
          }
          b.cooldown=(b.slow?.52:this.encore?.268:.354);
        }
      }
    }
    this.collect();
  }
}
