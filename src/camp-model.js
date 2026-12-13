import * as THREE from 'three';
import { Turntable } from './turntable.js';
import { animateSpark } from './arena-actors.js';
import { CampProps, strikeBeat } from './camp-props.js';
import { dressTwin, lumeFlower } from './story/cast.js';
import { CampEchoes } from './story/camp-echoes.js';

const smooth=THREE.MathUtils.smoothstep;
const mix=THREE.MathUtils.lerp;

// These are additive gestures over the C++ clips. The mixer may leave
// unchanged tracks alone, so restore the sampled transforms before sampling
// again. Never mutate the asset, the battle skeleton or the fitting room.
export class CampRig {
  constructor(hero,scene) {
    this.hero=hero;
    const pose=hero.userData.pose;
    this.player={step:.23,facing:[0,1]};
    this.game={player:this.player,active:false};
    this.yaw=-.34;
    this.overlay=[];
    this.props=new CampProps(scene);
    if (!pose.native) return;
    const track=joint=>{
      this.overlay.push({joint,rotation:joint.quaternion.clone(),position:joint.position.clone(),scale:joint.scale.clone()});
      return joint;
    };
    this.jacket=track(pose.model.getObjectByName('Jacket'));
    this.limbs=pose.hands.map((hand,i)=>({
      sleeve:track(hand.parent.parent), cuff:track(hand.parent), leg:track(pose.boots[i].parent), side:i?1:-1,
    }));
    this.brows=track(pose.model.getObjectByName('Brows'));
    track(pose.eyes);
    track(pose.antenna);
  }
  dress(meta) {
    Object.assign(this.player,{outfit:meta.outfit,crest:meta.crest,equipment:{...meta.loadout}});
  }
  sample(state) {
    const {time,dt,age,pose:task,walking,reduced,duration}=state;
    const {hero,player,game}=this, pose=hero.userData.pose;
    const gain=smooth(age,0,.46)*smooth(duration-age,0,.42)*(state.weight??1);
    const looking=task==='birds' || task==='water';
    const turn=state.yaw ?? (walking ? (state.towards?-.91:2.28) :
      looking ? -.16 : task==='read' ? -.08 : task==='welcome' ? -.29 : -.37);
    const diff=turn-this.yaw;
    this.yaw=reduced ? turn : this.yaw+Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*10));
    game.active=walking;
    player.moveCooldown=walking ? .18 : 0;
    // The baked run cycle covers two steps. Slow it down as the walk
    // eases into a stop and keep the feet in time with the distance moved.
    if (walking) player.step=THREE.MathUtils.clamp(dt*.126/Math.max(.0001,state.stride),.155,.45);
    player.facing[0]=Math.sin(this.yaw);
    player.facing[1]=Math.cos(this.yaw);
    let action=null;
    if (task==='welcome' && age>=.35 && age<=2.18) {
      const release=smooth(duration-age,0,.36);
      action={kind:'salute',age:mix(1.83,age-.35,release),duration:1.83};
    }
    if (task==='cheer' && age>=.15 && age<=1.16) action={kind:'skill',age:age-.15,duration:1.01,lift:.22};

    for (const {joint,rotation,position,scale} of this.overlay) {
      joint.quaternion.copy(rotation);
      joint.position.copy(position);
      joint.scale.copy(scale);
    }
    animateSpark(hero,game,action,time,dt,reduced && task!=='cheer');
    hero.rotation.y=this.yaw;
    pose.ring.visible=false;
    if (pose.native) {
      for (const {joint,rotation,position,scale} of this.overlay) {
        rotation.copy(joint.quaternion);
        position.copy(joint.position);
        scale.copy(joint.scale);
      }
      // Meet the lower refuge camera rather than looking above it.
      pose.head.rotation.x+=.185;
      pose.head.rotation.y+=state.glance || 0;
      this.brows.scale.y=task==='sleep' ? 1-gain*.73 : .75;
      this.brows.position.y+=.009;
      if (looking) this.reach(pose,task==='water',age,gain);
      if (task==='read') this.read(pose,age,gain);
      if (task==='sleep') this.nap(pose,age,gain);
      if (task==='warm' || task==='signal' || task==='smith' || task==='flowers')
        this.tend(pose,task,age,gain);
      if (task==='welcome' && action) {
        const wave=smooth(action.age,0,.42)*smooth(action.duration-action.age,0,.4);
        this.limbs[1].sleeve.rotation.z+=wave*(.33+.34*Math.sin(age*13));
        this.limbs[1].cuff.rotation.z+=wave*(.14+.21*Math.sin(age*13-.8));
      }
    }
    this.props.draw(pose,state,gain);
  }
  tend(pose,task,t,gain) {
    const low=task==='flowers', fire=task==='warm', smith=task==='smith';
    const beat=smith ? strikeBeat(t) : 0;
    const down=low?.16:fire?.06:.07*beat;
    const reach=low?.82:fire?1.31:smith?1.93-beat*1.15:1.76;
    this.jacket.position.y-=gain*down;
    this.jacket.rotation.x+=gain*(low?.28:.08+.15*beat);
    pose.head.rotation.x+=gain*(low?.19:fire?.16:smith?.17+.13*beat:-.19);
    pose.head.rotation.z+=gain*Math.sin(t*3)*.08;
    for (const {sleeve,cuff,leg,side} of this.limbs) {
      const used=fire || low || (smith ? side<0 : side>0);
      if (low) {
        leg.rotation.x-=gain*.9;
        leg.position.y-=gain*.19;
      }
      if(!used) continue;
      sleeve.rotation.x=mix(sleeve.rotation.x,-reach+.09*Math.cos(t*5+side),gain);
      sleeve.rotation.z=mix(sleeve.rotation.z,side*(fire?-.24:.29),gain);
      cuff.rotation.x-=gain*(.27+.12*Math.sin(t*6));
    }
  }
  reach(pose,watering,t,gain) {
    const {sleeve,cuff}=this.limbs[1];
    this.jacket.rotation.z+=gain*(.042+.027*Math.sin(t*4));
    pose.head.rotation.x+=gain*(watering ? .356 : .223);
    pose.head.rotation.y+=gain*((watering ? .58 : .818)+.062*Math.sin(t*2));
    pose.head.rotation.z-=gain*(watering ? .035 : .126);
    sleeve.position.x+=gain*(watering ? .055 : .044);
    sleeve.position.y+=gain*(watering ? .021 : 0);
    sleeve.rotation.x=mix(sleeve.rotation.x,-.69,gain);
    sleeve.rotation.z=mix(sleeve.rotation.z,(watering ? .97 : .81)+.045*Math.sin(t*3),gain);
    sleeve.rotation.y-=gain*.18;
    cuff.rotation.z+=gain*(watering ? -.042 : .128);
    cuff.rotation.x-=gain*.24;
    this.limbs[0].sleeve.rotation.z-=gain*.29;
  }
  read(pose,t,gain) {
    pose.head.rotation.x+=gain*(.396+.04*Math.sin(t*4));
    pose.head.rotation.y+=gain*(.153*Math.sin(t*4.65));
    for (const {sleeve,cuff,side} of this.limbs) {
      sleeve.rotation.x=mix(sleeve.rotation.x,-.748+.045*Math.sin(t*4),gain);
      sleeve.rotation.z=mix(sleeve.rotation.z,-side*.567,gain);
      cuff.rotation.x-=.49*gain;
      cuff.rotation.z-=.26*side*gain;
    }
  }
  nap(pose,t,gain) {
    const breath=Math.sin(2.7*t);
    this.jacket.position.y-=gain*(.157+.013*breath);
    this.jacket.rotation.x-=gain*.14;
    pose.head.rotation.x+=gain*(.42+.055*breath);
    pose.head.rotation.z+=gain*.24;
    pose.eyes.scale.y=mix(pose.eyes.scale.y,.14,gain);
    pose.antenna.rotation.z+=gain*(.41+.085*Math.sin(2.7*t-.5));
    for (const {sleeve,leg,side} of this.limbs) {
      leg.position.y-=gain*.147;
      leg.rotation.x-=gain*1.17;
      leg.rotation.z+=gain*side*.17;
      sleeve.rotation.x-=gain*.71;
    }
  }
}

// The three previews take turns using a single WebGL canvas. A fresh
// wardrobe or bestiary visit changes its resolution and its DOM parent.
export class CampModel extends Turntable {
  constructor(arena) {
    super(arena);
    arena.heroReady.then(()=>{this.ready=true;});
  }
  createModel() {
    super.createModel();
    this.camera.position.set(0,2.34,5);
    this.camera.lookAt(0,.843,0);
    this.rim.color.setHex(0x73ceff);
    this.rim.intensity=2.3;
    this.key.color.setHex(0xffdab0);
    this.key.intensity=2.26;
    const fire=new THREE.DirectionalLight(0xff983e,.73);
    fire.position.set(-4,.69,-2);
    this.hero=this.arena.makePlayer();
    this.scene.add(this.hero,fire);
    this.rig=new CampRig(this.hero,this.scene);
    this.echoes=new CampEchoes(this, (visitor,group)=>new CampRig(visitor,group));
  }
  span() { return 1.32; }
  dress(meta,portraitHost,memory) {
    this.meta=meta;
    this.portraitHost=portraitHost;
    this.glow=!!memory?.state.glow;
    const hub=portraitHost?.closest('#hub');
    this.companion=hub?.querySelector('#lume-model');
    this.memory=memory;
    this.lastTwin=null;
    this.changed=true;
  }
  // The siblings need separate skeletons but can share a renderer. Snapshot
  // Lume first and finish on Spark, whose WebGL canvas stays in the refuge.
  drawTwin({time,reduced}) {
    const host=this.companion;
    if (!host?.isConnected) return;
    if (!this.twin) {
      this.twin=this.arena.makePlayer();
      dressTwin(this.twin,'lume');
      this.duet=new THREE.Scene();
      for (const light of this.scene.children) if(light.isLight) this.duet.add(light.clone());
      this.duet.add(this.twin);
      this.twinGame={active:false,player:{outfit:'ember',step:.23,moveCooldown:0,invincible:0,ward:0,facing:[.55,1]}};
    }
    const dt=this.lastTwin==null?.2:time-this.lastTwin;
    if (this.lastTwin!=null && (reduced || dt>=0 && dt<1/20)) return;
    this.lastTwin=time;
    const wave=(time+1.22)%9.4;
    const gesture=wave<1.83 ? {kind:'salute',age:wave,duration:1.83}:null;
    this.twinGame.player.facing[0]=reduced?.6:.53+.27*Math.cos(time*1.16);
    animateSpark(this.twin,this.twinGame,gesture,time+.73,Math.max(.01,dt),reduced);
    const {pose}=this.twin.userData;
    pose.ring.visible=false;
    pose.suit.color.set(0x148794);
    this.render.render(this.duet,this.camera);
    const source=this.render.domElement;
    if (host.width!==source.width || host.height!==source.height) {
      host.width=source.width;
      host.height=source.height;
    }
    const ctx=host.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0,0,host.width,host.height);
    ctx.drawImage(source,0,0);
  }
  // Photograph the same dressed rig once per look. A 2D copy keeps the
  // badge on screen when the shared WebGL canvas moves into the wardrobe.
  updatePortrait() {
    const {hero,meta,render,rig,portraitHost}=this, pose=hero.userData.pose;
    if (!pose.native) return;
    const key=JSON.stringify([meta.outfit,meta.crest,meta.loadout,this.glow]);
    if (key!==this.portraitKey) {
      const {width:w,height:h}=render.domElement;
      const camera=this.camera.clone(), span=meta.crest==='classic' ? .746 : .826;
      Object.assign(camera,{top:span,bottom:-span,left:-span*w/h,right:span*w/h});
      camera.position.set(0,1.82,5);
      camera.lookAt(0,1.074,0);
      camera.updateProjectionMatrix();
      const {yaw}=rig, {speed}=pose;
      rig.sample({dt:0,age:0,time:0,duration:1,reduced:true,pose:'idle',walking:false});
      hero.rotation.y=.582;
      const scarf=pose.model.getObjectByName('Scarf'), angle=scarf.rotation.y;
      scarf.rotation.y=-1.87;
      render.render(this.scene,camera);
      scarf.rotation.y=angle;
      rig.yaw=yaw;
      pose.speed=speed;

      const canvas=this.portrait??=document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');
      canvas.width=canvas.height=200;
      const ctx=canvas.getContext('2d');
      if (!ctx) return;
      // Follow the lower arc of the brass rim but leave the antenna free.
      ctx.moveTo(0,0);
      ctx.lineTo(200,0); ctx.lineTo(200,122);
      ctx.arc(100,122,76,0,Math.PI);
      ctx.lineTo(0,122);
      ctx.clip();
      ctx.drawImage(render.domElement,(w-h)/2,0,h,h,0,0,200,200);
      this.portraitKey=key;
    }
    portraitHost.replaceChildren(this.portrait);
  }
  draw(host,state) {
    if (!this.ready || !host.isConnected || this.failed) return;
    if (!this.render) {
      try { this.createModel(); }
      catch(error) { this.failed=true; console.warn('Prévia de Faísca indisponível.',error); return; }
    }
    const density=this.arena.quality ? Math.max(1.75,Math.min(devicePixelRatio,2)) : 1.15;
    if (this.render.domElement.parentNode!==host || density!==this.density) {
      this.size=0;
      this.host=host;
      this.density=density;
      host.replaceChildren(this.render.domElement);
      host.dataset.model=this.hero.userData.pose.native ? 'spark' : 'fallback';
    }
    const still=state.reduced && this.soft && this.pose===state.pose && !this.changed;
    this.soft=state.reduced;
    if (!this.begin(state.dt,!still || this.echoes.needsLayout())) return;
    if (this.changed) {
      this.changed=false;
      this.rig.dress(this.meta);
      this.echoes.attach(host.closest('.haven-scene'),this.memory);
      if (this.glow && !this.flower && this.hero.userData.pose.native) {
        this.flower=lumeFlower();
        this.hero.userData.pose.head.add(this.flower);
      }
      if (this.flower) this.flower.visible=this.glow;
      this.updatePortrait();
    }
    this.pose=state.pose;
    this.echoes.draw(state);
    this.drawTwin(state);
    this.rig.sample(state);
    this.render.render(this.scene,this.camera);
  }
}
