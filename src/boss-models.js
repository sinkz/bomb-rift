import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CHAMPION_KEYS, CHAMPIONS } from './champions.js';

const definitions = {
  morthos: { height: 2.40, width: 1.95, movement: 'Walk', attack: 'BellSlam' },
  vulkar: { height: 2.40, width: 2.05, movement: 'Walk', attack: 'FurnaceBurst' },
  nyxara: { height: 2.60, width: 1.95, movement: 'Walk', attack: 'VoidCast' },
  briarok: { height: 2.40, width: 2.40, movement: 'Walk', attack: 'RootBloom' },
  fulgra: { height: 2.40, width: 2.40, movement: 'Walk', attack: 'Discharge' },
  nivor: { height: 2.80, width: 2.40, movement: 'Walk', attack: 'GlacierSlam' },
};

// Secondary poses stay local to the imported rig. These curves do not
// change the position of a guardian on the grid or the timing of a strike.
const gestures = {
  morthos:  { tint: 0xb479ff, lean: -.20, twist: -.25, rise: .06, coil: -.025, swing: .24 },
  vulkar:   { tint: 0xff732a, lean: -.14, twist:  .06, rise: .00, coil:  .092, swing: .18 },
  nyxara:   { tint: 0x41ebed, lean: -.12, twist:  .52, rise: .28, coil: -.044, swing: .14 },
  briarok:  { tint: 0x98dc54, lean:  .07, twist: -.41, rise: .00, coil:  .131, swing: .07 },
  fulgra:   { tint: 0x72dbff, lean:  .15, twist:  .13, rise: .05, coil:  .118, swing: -.15 },
  nivor:    { tint: 0x80d5ff, lean: -.24, twist:  .05, rise: .17, coil: -.025, swing: .21 },
};
const openColor = new THREE.Color(0x67ffcc);
const impactColor = new THREE.Color(0xffedd0);
const onStage = name => name === 'Solo' || name === 'Strike';
const loading = new WeakMap();
export const bossKeyFor = world => ({ ruins: 'morthos', forge: 'vulkar', abyss: 'nyxara', garden: 'briarok', storm: 'fulgra', frost: 'nivor' }[world] || world);
export const rivalKeyFor = (world,mini) => mini ? CHAMPION_KEYS[world] : bossKeyFor(world);
for (const [world,key] of Object.entries(CHAMPION_KEYS)) {
  definitions[key]={height:2.28,width:2.35,movement:'Walk',attack:'Attack',champion:true};
  gestures[key]={...gestures[bossKeyFor(world)],tint:CHAMPIONS[world].core};
}
// The portal bundles use lossless gzip for guardians and their Solo pieces.
export async function readRig(loader,url,signal) {
  const packed=url.endsWith('.rig');
  if (!packed && !signal) return loader.loadAsync(url);
  const response=await fetch(url,{signal});
  if (!response.ok) throw Error(response.statusText);
  const bytes=await response.arrayBuffer();
  if (!packed) return loader.parseAsync(bytes,'');
  const data=gunzipSync(new Uint8Array(bytes));
  return loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
}
export function loadBossLibrary(sources, keys = Object.keys(sources)) {
  if (!loading.has(sources)) {
    loading.set(sources, { library: new BossLibrary(new Map()), pending: new Map(), loader: new GLTFLoader() });
  }
  const state = loading.get(sources);
  return Promise.all(keys.map(key => {
    if (state.library.models.has(key)) return;
    if (!state.pending.has(key)) {
      const promise = readRig(state.loader,sources[key]).then(model => state.library.models.set(key, model))
        .catch(error => { state.pending.delete(key); throw error; });
      state.pending.set(key, promise);
    }
    return state.pending.get(key);
  })).then(() => state.library);
}

export class BossLibrary {
  constructor(models) { this.models = models; }
  has(world) { return this.models.has(bossKeyFor(world)); }
  create(world = 'ruins') {
    const key = bossKeyFor(world);
    const gltf = this.models.get(key);
    if (!gltf) throw new Error(`Personagem indisponível: ${key}`);
    return new BossActor(key, gltf, definitions[key]);
  }
}

export class BossActor {
  constructor(key, gltf, definition) {
    this.key = key; this.definition = definition; this.root = new THREE.Group();
    this.pose = new THREE.Group(); this.root.add(this.pose);
    this.model = clone(gltf.scene); this.pose.add(this.model); this.root.userData.actor = this;
    this.gesture = gestures[key];
    this.tint = new THREE.Color(this.gesture.tint);
    this.poseTime = this.impactTime = this.walkHold = this.windup = this.charge = 0;
    this.signature = false;
    this.mixer = new THREE.AnimationMixer(this.model);
    this.clips = new Map(gltf.animations.map(c => {
      const clip = c.clone(); clip.name = clip.name.replace(/\.\d+$/, '');
      return [clip.name, clip];
    }));
    this.clips.set('Hit', this.clips.get('Hurt'));
    this.clips.set('Enrage', this.clips.get('Stagger'));
    this.champion = !!definition.champion;
    this.native = this.champion || this.clips.has('Strike') && this.clips.has('Solo');
    if (this.native) {
      this.definition = { ...definition, attack: 'Attack' };
      this.clips.set('Spawn', this.clips.get('Entrance'));
      this.clips.set('Enrage', this.clips.get('Attack'));
      this.clips.set('Taunt', this.clips.get('Attack'));
    }
    this.current = null; this.shot = null; this.motion = 'Idle'; this.slow = false;
    // The atlas and arena share geometry, never their reactive tint.
    this.surfaces = new Map();
    this.model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      if (!this.surfaces.has(o.material)) this.surfaces.set(o.material, o.material.clone());
      o.material = this.surfaces.get(o.material);
    });
    this.transition('Idle', true, 1, 0); this.mixer.update(0); this.model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(this.model, true), size = bounds.getSize(new THREE.Vector3());
    // Fit the animated silhouette to the existing arena's cell scale.
    this.model.scale.setScalar(Math.min(definition.height / bounds.max.y, definition.width / size.x));
    this.floorHeight = bounds.max.y * this.model.scale.y;
    this.arenaScale = 1;
  }
  transition(name, loop, timeScale = 1, fade = .09) {
    const clip = this.clips.get(name); if (!clip) return false;
    const action = this.mixer.clipAction(clip);
    if (this.current !== action) {
      // Crossing the concert costume is a cut. Crossfading the scale of
      // the two sets of arms would briefly expose both sets of fingers.
      if (this.native && (onStage(name) || onStage(this.current?.getClip().name))) {
        this.mixer.stopAllAction();
        this.current = null;
      }
      const previous = this.current;
      // Reusing one-shot actions must restore their weight after a previous fade.
      action.stopFading().stopWarping().reset().setEffectiveWeight(1).setEffectiveTimeScale(timeScale);
      action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      action.clampWhenFinished = !loop; action.play();
      if (previous && fade) { previous.fadeOut(fade); action.fadeIn(fade); }
      else if (previous) previous.stop();
      this.current = action;
    } else {
      action.setEffectiveTimeScale(timeScale);
    }
    return true;
  }
  play(name, { duration, priority = 40, hold = false, next = null } = {}) {
    const clip = this.clips.get(name);
    if (!clip || (this.shot && this.shot.priority > priority)) return false;
    const seconds = duration ?? (name === this.definition.attack ? .85 : name === 'Hit' ? .24 : name === 'Spawn' ? 1.2 : clip.duration);
    // Restart repeated hits and bomb placements, including a clamped action.
    if (this.current?.getClip() === clip) { this.current.stop(); this.current = null; }
    this.transition(name, false, clip.duration / Math.max(.01, seconds));
    this.shot = { name, remaining: seconds, priority, hold, next };
    return true;
  }
  prepare(seconds, signature = false, strike = false, gesture = null) {
    if (!this.definition.attack) return;
    if (this.native) {
      const name = strike ? 'Strike' : this.clips.has(gesture) ? gesture : 'Attack';
      if (this.play(name, { duration: seconds, priority: 75 })) {
        this.windup = Math.max(.01, seconds);
        this.contact = strike ? 1 : this.clips.get(name).duration * .55;
        this.signature = signature;
      }
      return;
    }
    // Imported attacks contact the ground 125ms into the release.
    if (this.play('Windup', { duration: Math.max(.05, seconds - .125), priority: 75, next: this.definition.attack })) {
      this.windup = seconds;
      this.signature = signature;
    }
  }
  impact() {
    if (this.native && this.windup && this.shot?.priority === 75) {
      const action=this.current, clip=action.getClip();
      const seconds=clip.name==='Strike' ? .6 : .48;
      action.paused=false;
      action.time=this.contact;
      action.setEffectiveTimeScale((clip.duration-this.contact)/seconds);
      this.shot.remaining=seconds;
      this.mixer.update(0);
    }
    // Catch up to contact if a render stall skipped the handoff.
    if (this.shot?.name === 'Windup' && this.play(this.definition.attack, { priority: 75 })) {
      this.current.time = .125 * this.current.getEffectiveTimeScale();
      this.shot.remaining -= .125;
    }
    this.windup = 0;
    this.impactTime = .48;
  }
  stagger(duration = 4) {
    this.shot = null;
    this.windup = this.impactTime = 0;
    this.play('Stagger', { duration, priority: 90 });
  }
  changePhase() {
    if (this.shot?.hold) return;
    this.windup = this.impactTime = 0;
    this.shot = null;
    this.play('Enrage', { priority: 70, duration: .84 });
  }
  update(dt, { moving = false, slow = false, casting = false, castTimer, recovery = 0,
    hitFlash = 0, exposed = false, reducedMotion = false, solo = null, escape = null } = {}) {
    this.instrument?.restore();
    const exiting = this.native && !this.champion && escape != null;
    const concert = this.native && !this.champion && !!solo && !this.shot?.hold;
    if (exiting || (solo && !this.shot?.hold)) {
      this.windup = this.impactTime = this.walkHold = 0;
      this.shot = null;
      moving = false;
    }
    this.poseTime += dt;
    this.impactTime = Math.max(0, this.impactTime - dt);
    this.walkHold = moving ? .24 : Math.max(0, this.walkHold - dt);
    this.motion = !reducedMotion && (moving || this.walkHold > 0) ? this.definition.movement : 'Idle';
    this.slow = slow;
    const walkSpeed = slow && this.motion !== 'Idle' ? 1 / 1.8 : 1;
    // For the native rig, read the very same time as the warning mask and
    // the four-bar audio. Neither hit-stop nor a slow frame can add drift.
    if (concert || exiting) {
      this.transition(exiting ? 'Escape' : 'Solo', false, 0, exiting ? .064 : 0);
      const duration=this.current.getClip().duration;
      this.current.time=exiting ? (reducedMotion ? (escape < .75 ? 0 : duration) : escape*duration)
        : THREE.MathUtils.clamp(solo.time,0,duration);
      this.mixer.update(dt);
    } else if (this.native && this.windup && this.shot?.priority === 75 && casting) {
      const left = Math.max(0,castTimer ?? this.shot.remaining-dt);
      this.shot.remaining=left;
      this.current.setEffectiveTimeScale(0);
      this.current.time=this.contact * THREE.MathUtils.clamp(1-left/this.windup,0,1);
      this.mixer.update(dt);
    } else if (this.shot && !this.shot.hold && dt >= this.shot.remaining - 1e-7) {
      const { next, remaining } = this.shot;
      this.mixer.update(remaining);
      this.shot = null;
      if (next) this.play(next, { priority: 75 });
      else this.transition(this.motion, true, walkSpeed);
      const rest = Math.max(0, dt - remaining);
      this.mixer.update(rest);
      if (this.shot) this.shot.remaining -= rest;
    } else {
      if (!this.shot) this.transition(this.motion, true, walkSpeed);
      this.mixer.update(dt);
      if (this.shot && !this.shot.hold) this.shot.remaining -= dt;
    }

    const scale = reducedMotion ? 0 : 1;
    const remaining = this.shot?.name === 'Windup' ? this.shot.remaining + .125 : 0;
    this.charge = casting && this.windup > 0 ? THREE.MathUtils.clamp(1 - (castTimer ?? remaining) / this.windup, 0, 1) : 0;
    const { lean, twist, rise, coil, swing } = this.gesture;
    const strain = THREE.MathUtils.smoothstep(this.charge, 0, .81) * (this.signature ? 1.22 : 1) * scale * (this.native ? .16 : 1);
    const hit = this.impactTime / .48 * scale;
    const recoil = (hit * hit - .21 * Math.sin(Math.PI * hit)) * (this.native ? .28 : 1);
    const rest = Math.min(1, recovery * 3) * (1 - hit) * scale;
    const breath = Math.sin(this.poseTime * 3.1) * .011 * scale;
    const squash = coil * strain + .116 * recoil + rest * .043;
    this.pose.scale.set(1 + squash, 1 + breath - squash, 1 + squash);
    this.pose.rotation.set(lean * strain + swing * recoil + .061 * rest,
      twist * (strain - .66 * recoil), twist * .25 * rest);
    this.pose.position.y = rise * strain;
    this.instrument?.perform(solo,reducedMotion);
    const glow = strain * .077 + hit * .164;
    for (const [base, surface] of this.surfaces) {
      surface.emissive.copy(base.emissive);
      surface.emissiveIntensity = base.emissiveIntensity;
      if (base.emissive.r + base.emissive.g + base.emissive.b === 0)
        surface.emissive.lerp(this.tint, .018 + glow);
      else surface.emissiveIntensity *= 1 + glow * 1.6;
      if (exposed && !casting) surface.emissive.lerp(openColor, .075);
      if (hitFlash > 0 && !reducedMotion) surface.emissive.lerp(impactColor, Math.min(.34, hitFlash * 2));
    }
  }
  reset() {
    this.instrument?.stop();
    this.poseTime = this.impactTime = this.walkHold = this.windup = this.charge = 0;
    this.signature = false;
    this.pose.position.set(0, 0, 0);
    this.pose.rotation.set(0, 0, 0);
    this.pose.scale.setScalar(1);
    for (const [base, surface] of this.surfaces) {
      surface.emissive.copy(base.emissive);
      surface.emissiveIntensity = base.emissiveIntensity;
    }
    this.shot = null; this.current = null; this.motion = 'Idle'; this.mixer.stopAllAction();
    this.transition('Idle', true, 1, 0); this.mixer.update(0);
  }
  dispose() {
    this.instrument?.dispose();
    this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.model);
    const skeletons = new Set(); this.model.traverse(o => { if (o.isSkinnedMesh) skeletons.add(o.skeleton); });
    for (const skeleton of skeletons) skeleton.dispose();
    for (const surface of this.surfaces.values()) surface.dispose();
    this.surfaces.clear();
    this.root.removeFromParent();
  }
}
