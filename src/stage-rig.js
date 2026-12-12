import * as THREE from 'three';
import { stagePiece } from './stage-props.js';

// The exported guard has solid, single-bone fists (and Nyxara's staff is part
// of hers). Swap just those rigid islands for articulated playing limbs. The
// original skinned surfaces, including their welded outline, stay untouched.
const costumes = new WeakMap();
// Horizontal bounds of the entire solo, measured in the original rig's
// units. A fixed pivot at the centre of the performance keeps the front
// edge of a bell or turntable in frame without zooming on each beat.
export const recitalBounds = {
  morthos: {depth:.99, radius:2.88},
  vulkar:  {depth:.06, radius:3.09},
  nyxara:  {depth:.337,radius:1.8},
  briarok: {depth:.923,radius:2.76},
  fulgra:  {depth:.958,radius:3.1},
  nivor:   {depth:.06, radius:3.02},
};
const playingArm = /^(arm[LR]|(?:upper|lower|foot)[LR]0)$/;
function bodyOnly(mesh) {
  const source=mesh.geometry;
  if (costumes.has(source)) return costumes.get(source);
  const {skinIndex}=source.attributes;
  const removed=mesh.skeleton.bones.map(b=>playingArm.test(b.name));
  const index=source.index;
  const keep=[];
  for (let i=0; i<index.count; i+=3) {
    const first=index.getX(i);
    if (!removed[skinIndex.getX(first)]) keep.push(first,index.getX(i+1),index.getX(i+2));
  }
  let geometry=source;
  if (keep.length!==index.count) {
    geometry=new THREE.BufferGeometry();
    for (const [name,attr] of Object.entries(source.attributes)) geometry.setAttribute(name,attr);
    geometry.setIndex(keep);
  }
  costumes.set(source,geometry);
  return geometry;
}

export function concertCostume(model) {
  const swaps=[];
  model.traverse(mesh=>{
    if (!mesh.isSkinnedMesh) return;
    const stage=bodyOnly(mesh);
    if (stage!==mesh.geometry) swaps.push({mesh,stage,original:mesh.geometry});
  });
  return playing=>{
    for (const entry of swaps) entry.mesh.geometry=playing?entry.stage:entry.original;
  };
}

// Shoulder, elbow pole vector, segment lengths, wrist socket in hand space.
// Positive X is the right side of the frontal view. Props use the same
// coordinates as the original bind pose (one unit per Blender metre).
const profiles={
  morthos: [[.9,2.04,.008],[.82,-1,-.3],.71,.72,[.046,.02,-.263],'ringer'],
  nyxara:  [[.535,1.974,0],[1,-.63,-.38],.639,.649,[.287,-.067,-.276],'plucker'],
  briarok: [[.976,1.345,.074],[1,.171,-.51],.969,.814,[0,.227,-.457],'rootPaw'],
  fulgra:  [[.659,1.31,.636],[1,.57,-.4],.79,.92,[0,.178,-.264],'stylus'],
  nivor:   [[.67,1.415,.5],[.92,.18,-.62],.696,.637,[0,.349,-.45],'icePaw'],
  pick:    [[1.00,2.05,0],[.424,1,-.16],1.422,.844,[-.19,.337,.708],'pick'],
  fret:    [[.95,2.05,0],[.74,-.8,0],.74,.72,[.1,-.079,-.346],'fret'],
};
const v=(...p)=>new THREE.Vector3(...p);
const along=v(),bend=v(),y=v(),x=v(),z=v(),basis=new THREE.Matrix4();

function segment(mesh,start,end,side) {
  y.subVectors(end,start);
  mesh.position.copy(start);
  mesh.scale.y=y.length();
  y.normalize();
  // Keep the trim on the outside of the elbow as the forearm pitches.
  z.set(side,0,0);
  x.crossVectors(y,z).normalize();
  z.crossVectors(x,y);
  mesh.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));
}

export class PlayingArm {
  constructor(key,side,root,instrument,material) {
    const guitar=key==='vulkar';
    const [anchor,pole,a,b,socket,grip]=profiles[guitar?(side<0?'pick':'fret'):key];
    this.side=side;
    this.root=root;
    this.shoulder=v(...anchor);
    this.shoulder.x*=side;
    this.pole=v(...pole);
    this.pole.x*=side;
    this.upperLength=a;
    this.lowerLength=b;
    this.elbow=v();
    this.wrist=v();
    this.socket=v(...socket);
    this.pad=stagePiece(key+'Pad',material);
    this.pad.position.copy(this.shoulder);
    this.pad.scale.x=side;
    this.upper=stagePiece(key+'Upper',material);
    this.lower=stagePiece(key+'Lower',material);
    this.hand=stagePiece(grip,material);
    if (!guitar) this.hand.scale.x=side;
    root.add(this.pad,this.upper,this.lower);
    instrument.add(this.hand);
  }
  solve() {
    const {hand,root,shoulder,elbow,wrist,pole,side,upperLength:a,lowerLength:b}=this;
    // The grip is authored on the playing surface. Resolve back to the elbow,
    // never chase a previous frame's world matrix, even on a seek or pause.
    wrist.copy(this.socket);
    for (let part=hand;part!==root;part=part.parent) {
      part.updateMatrix();
      wrist.applyMatrix4(part.matrix);
    }
    along.subVectors(wrist,shoulder);
    const span=along.length();
    along.divideScalar(span);
    bend.copy(pole).addScaledVector(along,-pole.dot(along)).normalize();
    const run=(span*span+a*a-b*b)/(2*span);
    const height=Math.sqrt(Math.max(0,a*a-run*run));
    elbow.copy(shoulder).addScaledVector(along,run).addScaledVector(bend,height);
    segment(this.upper,shoulder,elbow,side);
    segment(this.lower,elbow,wrist,side);
  }
}
