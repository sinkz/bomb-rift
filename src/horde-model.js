import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bakeHorde, hordeSurface } from './horde-palette.js';

const clamp=n=>Math.max(0,Math.min(1,n));

// Only the warning locks the target. A caster may already be moving away,
// or still be in "cast" intent after the warning expired.
export function hordePose(local,e,moving,dt,soft,warning) {
  const disguised=e.type==='mimic' && !e.awake;
  const frozen=e.frozen>0 || e.stagger>0;
  const charge=e.windup>0, mend=e.mending>0;
  const preparing=!!warning || charge || mend;
  if (local.idle==null) local.idle=(e.id*.61803398875)%1;
  if (charge && !local.winding) local.tell=e.windup>.8?1.1:.8;
  if ((local.preparing && !preparing) || (local.hidden && !disguised)) {
    local.strike=local.hidden ? .32 : .44;
  }
  local.preparing=preparing;
  local.hidden=disguised;
  local.winding=charge;
  const age=frozen || soft ? 0 : dt;
  local.idle=(local.idle+age/2.4)%1;
  local.strike=Math.max(0,(local.strike||0)-age);
  // Finish a half step after reaching the cell. Do not cut from a raised
  // foot to the idle pose just because position damping crossed a threshold.
  let stride=local.stride||0;
  if (moving || stride) {
    const next=stride+age*(e.slow>0?.74:1)/.64;
    stride=!moving && Math.floor(2*next)!==Math.floor(2*stride) ? 0 : next%1;
  }
  local.stride=stride;
  let name='Idle',u=soft?0:local.idle;
  if (disguised) name='Disguise';
  else if (frozen) { name='Hurt'; u=.27; }
  else if (preparing) {
    name='Cast';
    u=soft ? .85 : warning ? 1-warning.timer/warning.duration :
      mend ? 1-e.mending/1.1 : 1-e.windup/local.tell;
  } else if (!soft && e.hitFlash>0) {
    name='Hurt'; u=1-e.hitFlash/.18;
  } else if (!soft && local.strike>0) {
    name='Strike'; u=1-local.strike/.44;
  } else if (!soft && stride) {
    name='Walk'; u=stride;
  }
  local.clip=name;
  local.phase=clamp(u);
  local.light=frozen ? -.95 : e.hitFlash>0 ? clamp(e.hitFlash/.18)*(soft?.16:.87) :
    preparing ? 1.01+.96*local.phase : e.slow>0 ? -.31 : 0;
  return local;
}

// A single colour draw (plus one optional shadow) per visible species.
// Preview has an independent instance buffer, so opening the field book in
// the middle of a run can never advance or overwrite the live animators.
export class HordeBatch {
  constructor(key,asset,capacity=16,preview=false) {
    this.key=key;
    this.clips=asset.clips;
    this.idleBounds=asset.idleBounds;
    this.labelHeight=asset.idleBounds.max.y+.16;
    this.geometry=preview ? new T.BufferGeometry().copy(asset.geometry) : asset.geometry;
    this.material=hordeSurface(asset.texture);
    this.depth=hordeSurface(asset.texture,'depth');
    this.resize(capacity);
    if (preview) {
      const ink=new T.InstancedMesh(this.geometry,hordeSurface(asset.texture,'ink'),1);
      ink.frustumCulled=false;
      this.mesh.add(ink);
    }
  }
  resize(capacity) {
    const old=this.mesh;
    const m=new T.InstancedMesh(this.geometry,this.material,capacity);
    m.name='horde-'+this.key;
    m.visible=false;
    m.frustumCulled=false;
    m.customDepthMaterial=this.depth;
    m.castShadow=true;
    m.receiveShadow=true;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const pose=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    pose.setUsage(T.DynamicDrawUsage);
    if (old) {
      m.instanceMatrix.array.set(old.instanceMatrix.array);
      pose.array.set(this.poses.array);
      old.parent?.add(m);
      old.removeFromParent();
      old.dispose();
      this.geometry.dispose();
    }
    m.count=old?.count??0;
    this.geometry.setAttribute('pose',pose);
    this.mesh=m;
    this.poses=pose;
  }
  begin() { this.mesh.count=0; this.mesh.visible=false; }
  place(local,transform) {
    const i=this.mesh.count;
    if (i===this.poses.count) this.resize(i*2);
    const clip=this.clips[local.clip];
    const x=clip.steps*local.phase, n=Math.floor(x);
    let a=clip.base+n,b=clip.base+Math.min(n+1,clip.steps),mix=x-n;
    if (local.lastClip!==local.clip) {
      local.from=local.frame;
      local.lastClip=local.clip;
    }
    // Cross-fade from the last sample of the wind-up to the first frames
    // of the follow-through, without an extra pair of vertex texture reads.
    if (local.clip==='Strike' && local.phase<.16 && local.from!=null) {
      a=local.from; b=clip.base+Math.round(x); mix=local.phase/.16;
    }
    local.frame=mix<.5?a:b;
    this.poses.setXYZW(i,a,b,mix,local.light);
    if (transform) {
      transform.updateMatrix();
      this.mesh.setMatrixAt(i,transform.matrix);
    }
    this.mesh.count++;
  }
  end() {
    if (!this.mesh.count) return;
    this.mesh.visible=true;
    this.mesh.instanceMatrix.needsUpdate=true;
    this.poses.needsUpdate=true;
  }
  preview(local,entity,moving,dt,soft,warning) {
    this.begin();
    this.place(hordePose(local,entity,moving,dt,soft,warning));
    this.end();
  }
}

export class Horde {
  constructor(parent,sources={}) {
    this.batches=new Map();
    this.previews=new Map();
    this.assets=new Map();
    this.ready=Promise.all(Object.entries(sources).map(async ([key,url])=>{
      try {
        const asset=bakeHorde(await new GLTFLoader().loadAsync(url));
        this.assets.set(key,asset);
        const batch=new HordeBatch(key,asset);
        this.batches.set(key,batch);
        parent.add(batch.mesh);
      } catch (error) {
        console.warn('Modelo da horda indisponível, usando a versão local.',key,error);
      }
    }));
  }
  preview(key) {
    if (!this.assets.has(key)) return;
    if (!this.previews.has(key)) this.previews.set(key,new HordeBatch(key,this.assets.get(key),1,true));
    return this.previews.get(key);
  }
  begin() { for (const batch of this.batches.values()) batch.begin(); }
  end() { for (const batch of this.batches.values()) batch.end(); }
}
