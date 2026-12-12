import { SpellField } from './spell-field.js';
import { elementalImpact, elements, prepareStrike, rimSpray } from './elemental-fx.js';
import { channel, contactBurst, hordeSpell, net } from './horde-spells.js';
import { encounterCast } from './battle-signals.js';
import { SoundWaves, releaseWave } from './solo-fx.js';
import { SOLOS } from './solo-score.js';
import { RiftExit } from './exit-fx.js';

const tau=Math.PI*2;
const {sin,cos}=Math;
const white=0xfffae6,mint=0x50ffdd;

function debris(f,p,u,quality,element) {
  const isWood=p.tile===2,seed=p.x*5+p.z*43;
  const fall=Math.min(1,(1-u)*3.5);
  // Stone caps split into four heavy wedges before shedding finer chips.
  // Each fragment turns about its own centre and has a ballistic arc.
  if (!isWood) {
    for (let j=0;j<(quality?4:2);j++) {
      const a=j*Math.PI*.5+.7854, spin=seed+j*17;
      const r=.193+u*(1.26+.71*cos(spin));
      const h=.62+(3.75+sin(spin)*1.43)*u-7.25*u*u;
      if (h<.02) continue;
      const x=p.x+cos(a)*r,z=p.z+sin(a)*r;
      const s=fall*Math.min(1,h*3.1);
      f.piece('bar',x,h,z,.43*s,.344*s,.433*s,j%2?0x675e83:0x444365,
        u*5.1,u*(4+cos(seed)),u*(j%2?9:-8));
      f.piece('gem',x,h+.047,z,.52*s,.31*s,.336*s,element.bright,
        u*5.1,u*(4+cos(seed)),u*(j%2?9:-8));
      if (u<.3) f.line(x,h,z,p.x,.47,p.z,.107*(1-u/.3),element.deep,true);
    }
  }
  for (let j=0;j<(quality?6:3);j++) {
    const a=seed+j*2.4,speed=1.1+.96*sin(seed*j+9);
    const h=.44+u*(3.1+2.7*sin(a)**2)-u*u*8.7;
    if (h<.016) continue;
    const scale=(.12+.09*speed)*fall;
    f.piece('bar',p.x+cos(a)*u*speed,h,p.z+sin(a)*u*speed,scale*(isWood?2.3:1),
      scale*(isWood?.4:.88),scale,isWood?(j%2?0xffc675:0xb86b40):(j%2?0x86859f:0x4d476b),a+u*7,a-u*8,6*u);
  }
}
function sparks(f,e,u) {
  const shield=e.type==='blocked',hit=e.type==='hurt',parry=e.parry;
  const {x,z}=parry?e.target:e;
  const h=shield || hit?.83:e.type==='mimicAwake'?.87:.23;
  const tint=shield||parry?mint:hit?0xff3c48:0xffc84d;
  for (let i=0;i<11;i++) {
    const a=i*2.399;
    const r=.21+u*(.8+.67*sin(a)**2);
    const y=h+(.3+cos(2*a)**2)*sin(u*Math.PI)*1.2;
    const color=i%3===0?white:tint;
    if (shield) f.piece('gem',x+cos(a)*r,y,z+sin(a)*r,.19*(1-u),.6*(1-u),.136*(1-u),color,a+u*3,a+u*5);
    else f.line(x+r*cos(a),y,z+r*sin(a),x+(r+.7)*cos(a),y+.3*(1-u),z+(r+.7)*sin(a),.14*(1-u),color,true);
  }
}

export class SpellFX {
  constructor(scene) {
    this.field=new SpellField(scene);
    this.waves=new SoundWaves(scene);
    this.exit=new RiftExit(scene);
    this.active=[];
  }
  effect(event,life) {
    if (this.active.length>=20) this.active.shift();
    this.active.push({event,life,age:0});
  }
  handle(scene,event) {
    const {game:g,reducedMotion:soft}=scene;
    const {type,x,z,cells,source}=event;
    if (type==='arena' || type==='map') {
      this.active.length=0;
      this.waves.mesh.visible=false;
      this.exit.mesh.visible=false;
      this.entering=null;
      this.field.begin(g); this.field.end();
      return;
    }
    if (type==='boss' || type==='champion') {
      if (g.finale) this.entering={id:g.finale.id,delay:.52};
    }
    if (type==='rimFall' && !soft) this.effect(event,1.37);
    if (type==='instrumentHit') {
      const {target,world}=event, score=SOLOS[world];
      scene.pulse(target.x,target.z,score.light,1.63,.28);
      scene.impactLight(target.x,target.z,score.color,21,6,1);
      if (!soft) {
        scene.hit(.061);
        scene.burst(target.x,target.z,score.light,12,4.1,{geo:'crystal',y:.77,spread:.44});
      }
    }
    if (type==='soloStart') {
      scene.pulse(x,z,SOLOS[event.world].light,3.7,.49);
      scene.impactLight(x,z,SOLOS[event.world].color,13,5,2.8);
    }
    if (type==='soloImpact') {
      const tint=event.reflected?mint:SOLOS[event.world].light;
      const at=event.reflected?event:event.origin;
      scene.pulse(at.x,at.z,tint,event.bar===1?5.68:3.19,.43);
      scene.impactLight(at.x,at.z,tint,17,5,.72);
      if (!soft) {
        this.effect(event,.656);
        scene.shake=Math.max(scene.shake,event.reflected?.21:.069);
        if (event.reflected || event.bar===3) scene.hit(.041);
      }
    }
    if (type==='slamLanded') {
      const tint=event.parry?mint:event.color;
      const p=event.parry?event.target:event.jump?event:event.target;
      scene.pulse(p.x,p.z,tint,event.jump?3.93:2.71,.52);
      scene.impactLight(p.x,p.z,tint,24,5,.7);
      if (event.parry) this.effect(event,.52);
      if (!soft) {
        scene.shake=Math.max(scene.shake,event.jump?.26:.16);
        scene.hit(event.jump?.068:.036);
      }
    }
    if (type==='barriersBroken') {
      if (!soft) this.effect(event,.88);
      let flares=0;
      for (const p of cells) {
        scene.burst(p.x,p.z,p.tile===2?0xffb463:0xaba9cd,6,2.12,{y:.5,spread:.61,gravity:8});
        if (p.tile===1 && !soft && flares++<4) {
          scene.pulse(p.x,p.z,SOLOS[g.biome.id].light,.94,.33);
          scene.burst(p.x,p.z,0x978eb6,4,1.2,{geo:'sphere',y:.31,spread:.8,size:1.14,lift:.66,gravity:1.86});
        }
      }
    }
    if (type==='enemyExplosion') {
      if (source?.tipo==='boss' || source?.tipo==='champion') this.effect(event,.73);
      else if (source?.tipo==='spore' || source?.tipo==='wisp') {
        const tint=source.tipo==='spore'?0xcaf52e:0x36ffe0;
        for (const c of cells) scene.burst(c.x,c.z,tint,7,2.11,{y:.24,geo:'crystal',size:1.55,gravity:3});
        this.effect(event,.73);
      }
    }
    if (type==='enemyHeal') {
      scene.impactLight(x,z,mint,7,2);
      this.effect(event,.6);
    }
    if (type==='blocked' || type==='mimicAwake' || type==='hurt' && event.de?.tipo!=='chao') this.effect(event,.44);
    if (type==='chargeTrail') this.effect(event,.34);
    if (type==='webBurst') this.effect(event,.44);
    if ((type==='hurt' || type==='blocked') && !soft && ['beetle','mimic','ember','slime'].includes(event.de?.tipo)) {
      const attacker=g.enemies.find(e=>e.x===x && e.z===z && e.type===event.de.tipo);
      const model=attacker && scene.objects.get(attacker.id);
      if (model) model.userData.strike=.44;
    }
  }
  frame(scene,dt,combatDt=dt) {
    const {game:g,time:t,reducedMotion:soft,quality}=scene, f=this.field;
    const element=elements[g.biome.id];
    f.begin(g);
    this.exit.frame(scene,f);
    if (this.entering && (this.entering.delay-=combatDt)<=0) {
      const b=g.finale;
      if (b?.id===this.entering.id) {
        const color=g.biome.color;
        scene.pulse(b.x,b.z,color,3.15,.48);
        scene.burst(b.x,b.z,element.bright,16,3.7,{spread:1.15,y:.33});
        scene.impactLight(b.x,b.z,color,24,5);
        if (!soft) {
          scene.shake=Math.max(.24,scene.shake);
          scene.hit(.068);
          const cells=[];
          for(let i=0;i<7;i++) cells.push({x:b.x+1.16*cos(i*tau/7),z:b.z+1.16*sin(i*tau/7)});
          this.effect({type:'arrival',x:b.x,z:b.z,cells},.73);
        }
        const actor=scene.objects.get(b.id);
        if (actor) actor.userData.touchdown=.42;
      }
      this.entering=null;
    }
    const cast=encounterCast(g);
    if ((cast?.slam || cast?.solo || cast?.strike) && !g.finale.stagger) prepareStrike(f,scene,cast,element);
    this.waves.frame(f,scene,cast);
    if (g.player.slow>0) net(f,g.player.x,g.player.z,g.player.slow);
    for (const w of g.warnings) if (w.caster && !w.champion) hordeSpell(f,w,soft);
    for (const e of g.enemies) if (e.mending>0 || e.windup>0 || e.type==='mimic') channel(f,scene,e);
    // Update the compact pool in place. No scene nodes survive a stage change.
    let keep=0;
    for (const slot of this.active) {
      const e=slot.event;
      slot.age+=dt;
      if (slot.age>=slot.life || soft) continue;
      const u=slot.age/slot.life;
      this.active[keep++]=slot;
      if (e.type==='rimFall') {
        rimSpray(f,g,e.cells,element,slot.age,quality);
      } else if (e.type==='soloImpact') {
        releaseWave(f,e,u,quality);
      } else if (e.type==='barriersBroken') {
        for (const p of e.cells) debris(f,p,u,quality,element);
      } else if (e.type==='enemyExplosion' || e.type==='arrival') {
        const theme=e.source?.tipo==='spore'?elements.garden:e.source?.tipo==='wisp'?elements.abyss:element;
        elementalImpact(f,e.cells,theme,slot.age,quality,t-slot.age);
      } else if (e.type==='enemyHeal') {
        contactBurst(f,'oracle',e.x,e.z,.44*u);
      } else if (e.type==='webBurst') {
        for (const c of e.cells) contactBurst(f,'weaver',c.x,c.z,slot.age);
      } else if (e.type==='chargeTrail') {
        const [dx,dz]=e.chargeDir || [0,0];
        for (let i=0;i<3;i++) {
          const q=(i-1)*.24;
          f.line(e.x+q*dz,.2,e.z-q*dx,e.x-dx+q*dz,.48,e.z-dz-q*dx,.27*(1-u),i?0xf5320b:0xffbb18,true);
        }
      } else {
        sparks(f,e,u);
        if (e.de && ['beetle','mimic','ember','slime'].includes(e.de.tipo))
          contactBurst(f,e.de.tipo,e.x,e.z,slot.age);
      }
    }
    this.active.length=keep;
    f.end();
  }
}
