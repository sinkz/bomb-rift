import * as THREE from 'three';

const clamp = v => Math.max(0,Math.min(1,v));
const smooth = u => u*u*(3-2*u);
const pi = Math.PI;

// All offsets live on the visual root. The warning's authoritative timer
// keeps feet, shockwave and damage in sync even through visual hit-stop.
export function flightPose(w) {
  const slam = w?.slam;
  if (!slam) return null;
  const u=clamp(1-w.timer/slam.flight);
  const push=u ? 0 : Math.sin(pi*clamp(1-(w.timer-slam.flight)/.32));
  const bell=slam.kind==='bell', rising=slam.kind==='tide', root=slam.kind==='roots';
  const peak=u*(1-u)*4;
  const arc=rising ? Math.sqrt(peak) : peak;
  const progress=slam.jump ? smooth(u) : 0;
  const x=THREE.MathUtils.lerp(slam.from.x,slam.to.x,progress);
  const z=THREE.MathUtils.lerp(slam.from.z,slam.to.z,progress);
  const lift=arc*slam.height*(slam.jump?1:.42);
  const tilt=peak*(u-.52)*(bell?1.55:1.04) + push*.11;
  const twist=slam.jump && (rising || root) ? smooth(u)*2*pi : peak*(bell?-.27:.23);
  return {u,x,z,lift,push,tilt,twist,peak};
}

// Preserve the imported animation beneath the additive gesture. Restore the
// previous sample before advancing the clip, including on a paused frame.
const rigPose=new WeakMap();
const xAxis=new THREE.Vector3(1,0,0),zAxis=new THREE.Vector3(0,0,1);
const delta=new THREE.Quaternion();
export function resetGesture(actor) {
  const parts=rigPose.get(actor);
  if (!parts?.active) return;
  for(const {bone,base} of parts) bone.quaternion.copy(base);
  parts.active=false;
}

function accentFlight(actor,kind,pose,landing) {
  const peak=pose?.peak || 0, u=pose?.u || 0, push=pose?.push || 0;
  if (!peak && !landing && !push) return;
  let parts=rigPose.get(actor);
  if (!parts) {
    parts=[];
    actor.model.traverse(bone=>{
      if (!bone.isBone || !/^(arm|head|torso|upper|lower)/.test(bone.name)) return;
      parts.push({bone,base:bone.quaternion.clone(),side:bone.name.includes('L')?-1:1});
    });
    rigPose.set(actor,parts);
  }
  parts.active=true;
  const legs=['briarok','fulgra','nivor'].includes(actor.key);
  const launch=peak*(1-smooth(clamp((u-.52)/.42)));
  for(const {bone,base,side} of parts) {
    base.copy(bone.quaternion);
    const name=bone.name;
    let x=0,z=0;
    if (name==='head') x=peak*.21+push*.12-landing*.17;
    if (name==='torso') x=landing*.17-peak*.083;
    if (name.startsWith('arm')) {
      // Swing the bell hand overhead, twist the furnace's shoulders outward,
      // or sweep both sleeves through the water.
      if (kind==='bell') {x=-(side>0?1.04:.31)*launch+.29*landing; z=side*.29*peak;}
      if (kind==='meteor') {x=-.72*launch-.14*peak;z=side*.47*peak;}
      if (kind==='tide') {x=-.08*peak;z=side*.82*peak;}
      if (legs) {x=-.31*launch; z=side*.18*peak;}
    }
    if (name.startsWith('upper')) {
      if (legs) {
        const splay=kind==='bolt'?.34:kind==='glacier'?.21:.27;
        z=side*(splay*peak-.1*landing);
        x=launch*(name.endsWith('0')?-.38:.27);
      } else x=peak*(side>0?-.68:.26)-.21*push;
    }
    if (name.startsWith('lower')) {
      x=(legs?.22:.57)*peak+.31*push-.18*landing;
    }
    if (x) bone.quaternion.premultiply(delta.setFromAxisAngle(xAxis,x));
    if (z) bone.quaternion.premultiply(delta.setFromAxisAngle(zAxis,z));
  }
}

export function animateEncounter(scene,obj,entity,warning,dt) {
  const local=obj.userData;
  const actor=local.actor;
  const {reducedMotion:soft} = scene;
  const drop=local.drop;
  if (actor) obj.position.y=0;
  if (drop!=null) {
    local.drop=Math.max(0,drop-dt);
    if (local.drop===0) delete local.drop;
  }
  local.touchdown=Math.max(0,(local.touchdown || 0)-dt);
  const landing=local.touchdown/.42;
  if (local.rebound) {
    const {x,z,px,pz}=local.rebound;
    const u=soft ? 1 : clamp((1-landing)*1.75);
    // First hit the lit tile. Then bounce back into the bomb's lane.
    const k=1-(1-u)**2;
    obj.position.set(THREE.MathUtils.lerp(x,px,k),.32*Math.sin(pi*u),THREE.MathUtils.lerp(z,pz,k));
    if (u===1) delete local.rebound;
  }
  const warningPose=flightPose(warning);
  if (soft) { local.airborne=false; delete local.returning; return; }
  const group=actor?.pose || obj;
  const recoil=Math.sin(pi*landing**3);
  let squash=.18*recoil;
  if (actor && !actor.native) accentFlight(actor,warning?.slam?.kind,warningPose,recoil);
  if (drop>0) {
    const t=clamp(local.drop/.52);
    obj.position.y+=t*t*4.65;
    group.rotation.x-=.24*t;
  }
  if (warningPose) {
    const {x,z,tilt,twist,lift,push,peak,u}=warningPose;
    if (u>0) {
      const [px,pz]=scene.at(x,z);
      obj.position.set(px,lift,pz);
    }
    group.rotation.x+=tilt;
    if (actor) group.rotation.y+=twist;
    else {
      const dx=warning.slam.to.x-entity.x, dz=warning.slam.to.z-entity.z;
      if (dx || dz) obj.rotation.y=Math.atan2(dx,dz)+twist;
      group.rotation.z+=Math.sin(u*pi)*.139;
      if (entity.champion) {
        const side=warning.slam.kind==='bell'?1:0;
        for (const sign of [-1,1]) {
          const arm=obj.getObjectByName(sign>0?'step-a':'step-b');
          if (!arm) continue;
          const swing=peak*(side && sign<0?.12:.51);
          arm.position.x+=sign*.28*peak;
          arm.position.y+=swing;
          arm.position.z+=peak*.28;
          arm.rotation.z+=sign*peak*.21;
          const light=obj.getObjectByName(arm.name+'-glow');
          if (light) {light.position.copy(arm.position); light.rotation.copy(arm.rotation);}
        }
      }
    }
    squash+=.17*push-.085*peak;
  } else if (local.returning) {
    // The threshold can be crossed during a long jump. Ease the visible
    // figure into the mouth of its portal without moving any damage cells.
    const {start,tilt,turn}=local.returning;
    const gate=scene.game.transition;
    const u=gate?.kind==='flee' ? clamp((gate.duration-gate.timer)/.46) : 1;
    const [px,pz]=scene.at(entity.x,entity.z);
    const k=smooth(u);
    obj.position.set(THREE.MathUtils.lerp(start.x,px,k),start.y*(1-u*u),THREE.MathUtils.lerp(start.z,pz,k));
    group.rotation.x+=tilt*(1-k);
    group.rotation.y+=turn*(1-k);
    if (u>=1) delete local.returning;
  } else if (local.airborne) {
    // Breaking an anchor cancels the jump as well as its hit.
    const [px,pz]=scene.at(entity.x,entity.z);
    obj.position.set(px,0,pz);
  }
  local.airborne=!!warningPose?.u;
  if (entity.stagger>0 && !actor) {
    group.rotation.x+=.24;
    group.rotation.z+=.11*Math.sin(scene.time*4);
    squash+=.12;
  }
  group.scale.x*=1+squash;
  group.scale.z*=1+squash;
  group.scale.y*=1-squash;
}

export function poseEvent(scene,event) {
  const obj=scene.objects.get(event.id || scene.game.finale?.id);
  if (!obj) return;
  if (event.type==='bossFlee') {
    const local=obj.userData;
    if (!scene.reducedMotion && (local.airborne || local.rebound)) {
      const {x,y}=(local.actor?.pose || obj).rotation;
      local.returning={start:obj.position.clone(),tilt:x,turn:Math.atan2(Math.sin(y),Math.cos(y))};
    }
    local.airborne=false;
    local.touchdown=0;
    delete local.rebound;
  }
  if (event.type==='slamLanded' || event.type==='bossTeleport') {
    const [px,pz]=scene.at(event.x,event.z);
    obj.position.set(px,0,pz);
    obj.userData.touchdown=.42;
    obj.userData.airborne=false;
    delete obj.userData.rebound;
    if (event.jump && event.target && !scene.reducedMotion) {
      const [x,z]=scene.at(event.target.x,event.target.z);
      const back=Math.abs(x-px)+Math.abs(z-pz);
      if (back>0 && back<=2) obj.userData.rebound={x,z,px,pz};
    }
  }
  if ((event.type==='boss' || event.type==='champion') && !obj.userData.actor?.native) obj.userData.drop=.52;
}

// Keep the animated pieces after gameplay removes the champion. Its arms and
// lights share a trajectory. No mesh, material or damage hitbox is cloned.
export function retireChampion(scene,event) {
  const model=scene.objects.get(event.id);
  if (!model || scene.reducedMotion) return;
  scene.objects.delete(event.id);
  const [x,z]=scene.at(event.x,event.z);
  const start=model.position.clone();
  const groups=new Map();
  for (const part of [...model.children]) {
    const name=part.name.replace(/-glow$/,'');
    let joint=groups.get(name);
    if (!joint) {
      const side=name==='step-a'?1:name==='step-b'?-1:0;
      const pivot=new THREE.Group();
      pivot.position.set(side*.89,side?1.1:name==='plume'?2.5:1.26,side?.24:0);
      joint={pivot,base:pivot.position.clone(),side};
      groups.set(name,joint);
      model.add(pivot);
    }
    part.position.sub(joint.base);
    joint.pivot.add(part);
  }
  scene.fallenChampion={model,start,x,z,age:0,groups,scale:model.scale.clone()};
}

export function fallChampion(scene,dt) {
  const fall=scene.fallenChampion;
  if (!fall) return;
  const {model,start,x,z,groups,scale}=fall;
  const age=fall.age+=dt;
  if (age>=1.3 || scene.reducedMotion) {
    model.removeFromParent();
    scene.fallenChampion=null;
    return;
  }
  const sink=smooth(clamp(age/.33)),fade=smooth(clamp((age-.82)/.48));
  const pop=Math.sin(Math.PI*clamp(age/.4));
  model.position.set(THREE.MathUtils.lerp(start.x,x,sink),start.y*(1-sink)+pop*.26,THREE.MathUtils.lerp(start.z,z,sink));
  model.scale.set(scale.x*(1+pop*.09),scale.y*(1-.19*sink),scale.z);
  for (const {pivot,base,side} of groups.values()) {
    const u=clamp((age-.2)/.84);
    pivot.scale.setScalar(1-fade*.998);
    if (side) {
      pivot.position.set(base.x+side*u*1.47,Math.max(.29,base.y+u*3.6-u*u*6),base.z+.74*u);
      pivot.rotation.set(-u*3.2,u*side*2.1,side*u*3.7);
    } else {
      pivot.position.y=base.y-sink*.17+.63*fade;
      pivot.rotation.x=-pop*.21+sink*.42;
      pivot.rotation.z=-sink*.17;
    }
  }
}
