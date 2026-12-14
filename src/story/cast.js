import * as T from 'three';
import { animateSpark } from '../arena-actors.js';
import { orbitInstrument, INSTRUMENTS } from './instruments.js';
import { BEAT } from './score.js';

const tau=2*Math.PI;
export const motifColors=[0xd5a1ff,0xff824a,0x58fff6,0xb9ff73,0xf976ed,0x82cfff];
const zeroSuit=0x613889;
const petalMat=new T.MeshStandardMaterial({color:0xffd141,emissive:0xff7112,emissiveIntensity:.37,metalness:.33,roughness:.35});
const centreMat=new T.MeshStandardMaterial({color:0x70fffa,emissive:0x02ffef,emissiveIntensity:1.1});
const petalGeom=new T.SphereGeometry(1,14,8);
export function lumeFlower() {
  const blossom=new T.Group();
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2+.33;
    const petal=new T.Mesh(petalGeom,petalMat);
    petal.scale.set(.044,.068,.026);
    petal.position.set(-.06*Math.sin(angle),.06*Math.cos(angle),0);
    petal.rotation.z=angle;
    blossom.add(petal);
  }
  const centre=new T.Mesh(petalGeom,centreMat);
  centre.scale.setScalar(.035);
  centre.position.z=.024;
  blossom.add(centre);
  blossom.position.set(.327,.199,.346);
  blossom.rotation.set(-.27,.53,.14);
  return blossom;
}

// C++26 export colours are vertex attributes shared by every Spark actor.
// Only duplicate this actor's paint. Geometry, clips and equipment stay put.
export function dressTwin(root,role='zero') {
  const pose=root.userData.pose;
  const zero=role==='zero';
  if (!pose.native) return;
  pose.model.traverse(part=>{
    if (!part.isSkinnedMesh || !part.geometry.attributes.color || !part.material.vertexColors) return;
    const {color:src,position,skinIndex}=part.geometry.attributes;
    const target=src.clone();
    const material=part.material.name;
    for(let i=0;i<src.count;i++) {
      const node=part.skeleton.bones[skinIndex.getX(i)].name;
      const r=src.getX(i),g=src.getY(i),b=src.getZ(i);
      const x=position.getX(i), y=position.getY(i),z=position.getZ(i);
      const scarf=node==='Scarf'||node.startsWith('Tail')||(node==='Jacket' && material==='Lacquer');
      const cream=material==='Lacquer' && b>.13;
      if (scarf) target.setXYZ(i,...(zero?[r*.54,r*.017,r*.183]:[r,r*.59,r*.028]));
      else if (!zero) {
        if (node==='Helmet' && cream && Math.abs(x)<.129 && y>1.291)target.setXYZ(i,r*.015,g*.48,b*.57);
      } else if (node==='Gaze'||node==='Brows') target.setXYZ(i,1,.972,.83);
      else if(node==='Helmet' && z>.438 && Math.abs(x)<.323 && y>.81 && y<1.2) target.setXYZ(i,.006,.002,.013);
      else if(cream) target.setXYZ(i,r*.101,g*.081,b*.24);
      else if(material==='ChasedMetal') target.setXYZ(i,r*.68,g*.46,b*.95);
      else if(material==='Lacquer') target.setXYZ(i,r,.076*r,.35*r);
      else if(material==='Mineral') target.setXYZ(i,r*.68,g*.42,b*.93);
    }
    part.geometry.setAttribute('color',target);
  });
  if(!zero) {
    const clip=lumeFlower();
    clip.position.set(-.304,.206,.37);
    clip.rotation.y=-.51;
    clip.scale.setScalar(1.18);
    pose.head.add(clip);
    return;
  }
  // Fracture follows the domed helmet and splits around the eye seal.
  const fissure=new T.MeshBasicMaterial({color:new T.Color(2.9,.54,.115),toneMapped:false});
  const seam=points=>{
    for(let i=1;i<points.length;i++) {
      const a=new T.Vector3(...points[i-1]),b=new T.Vector3(...points[i]);
      const part=new T.Mesh(new T.CylinderGeometry(.006,.012,a.distanceTo(b)+.009,6),fissure);
      part.position.copy(a).lerp(b,.5);
      part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
      pose.head.add(part);
    }
  };
  seam([[.041,.405,-.052],[.118,.38,.127],[.093,.354,.21],[.181,.309,.292],
    [.151,.264,.343],[.247,.204,.4],[.203,.154,.456],[.229,.114,.492],[.217,.061,.497]]);
  seam([[.151,.264,.343],[.098,.244,.403],[.073,.206,.444]]);
  seam([[.247,.204,.4],[.282,.229,.345],[.335,.194,.296]]);
  seam([[.041,.405,-.052],[.091,.365,-.18],[.023,.318,-.298],[.085,.24,-.373]]);
  pose.fissure=fissure;
}

export function createZero(scene) {
  const root=new T.Group(),body=scene.makePlayer();
  dressTwin(body);
  body.scale.setScalar(1.68);
  root.add(body);
  const pieces=INSTRUMENTS.map((key,i)=>{
    const piece=orbitInstrument(key);
    piece.scale.setScalar(.47);
    const crystal=new T.Mesh(new T.OctahedronGeometry(.086),
      new T.MeshBasicMaterial({color:new T.Color(motifColors[i]).multiplyScalar(1.91)}));
    crystal.position.y=-.932;
    piece.add(crystal);
    root.add(piece);
    return piece;
  });
  const circle=new T.Mesh(new T.RingGeometry(.788,.849,56,1,0,5.72),
    new T.MeshBasicMaterial({color:0xff75d5,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
  circle.rotation.x=-Math.PI/2;
  circle.position.y=.065;
  root.add(circle);
  const p={step:.34,invincible:0,moveCooldown:0,ward:0,outfit:'ember',facing:[0,1]};
  root.userData={zero:true,body,pieces,circle,proxy:{player:p,active:true,phase:'boss'},labelHeight:3.42};
  return root;
}

export function poseZero(scene,obj,b,moving,dt) {
  const {body,pieces,circle,proxy}=obj.userData;
  const {game,reducedMotion:soft}=scene;
  const {pose}=body.userData;
  const time=b.musicTime, beat=time/BEAT;
  const cast=game.warnings[0];
  const cue=cast ? Math.min(1,1-cast.timer/cast.duration) : 0;
  const hit=Math.max(0,b.hitFlash/.18);
  const open=b.recovery>0;
  const trigger=soft?0:Math.exp(-4.5*(beat%1));
  const aim=cast?.origin || game.player;
  const p=proxy.player;
  proxy.active=game.active;
  p.facing=moving ? b.facing : [aim.x-b.x,aim.z-b.z];
  if(!p.facing[0]&&!p.facing[1])p.facing=[.55,1];
  p.moveCooldown=moving?.21:0;
  const gesture=hit>0 ? {kind:'hurt',duration:.28,age:(1-hit)*.27} :
    cast ? {kind:cue>.73?'bomb':'skill',duration:1,age:cue>.73?(cue-.73)*2:cue+.04} :
    open ? {kind:'blocked',duration:1,age:.78} : null;
  animateSpark(body,proxy,gesture,time,dt,soft);
  pose.suit.color.set(zeroSuit);
  pose.ring.material.color.setHex(0x9b48ff);
  pose.ring.material.emissive.setHex(0x7e1a75);
  if (pose.fissure) pose.fissure.color.setRGB(2.18+trigger,.35+cue,.095+.8*cue);
  const descent=soft ? 0 : 3.22*(b.entry/1.3)**2;
  const leap=cast?.jumpTarget && !soft ? T.MathUtils.smoothstep(cue,.4,1) : 0;
  const hop=Math.sin(Math.PI*leap);
  const landing=cast?.jumpTarget || aim;
  body.position.set(leap*(landing.x-b.x),descent+1.84*hop+.03*trigger,leap*(landing.z-b.z));
  body.rotation.x=open?.145:cast?-.097*Math.sin(cue*Math.PI):0;
  circle.material.color.setHex(open?0x46ffdf:motifColors[b.motif]);
  circle.material.opacity=.59+.36*trigger;
  circle.scale.setScalar(open?1.22:1+.17*trigger);
  circle.rotation.z=soft?0:time*1.44;
  for(let i=0;i<pieces.length;i++){
    const part=pieces[i], playing=cast && cast.motif===i;
    const angle=tau*i/6+(soft?.32:beat*tau/32);
    const radius=playing?1.83:1.48+.084*trigger;
    const life=open?.64:playing?1.54:1;
    const rise=soft?0:Math.sin(beat*.61+1.8*i)*.19;
    part.position.set(Math.cos(angle)*radius,1.68+rise+(playing?.84:0),Math.sin(angle)*radius);
    part.position.add(body.position);
    // Pull back an orbiting instrument as it crosses the player's silhouette.
    // Distance in camera space works with either mobile or desktop zoom.
    const view=scene.camera.matrixWorldInverse.elements;
    const dx=part.position.x+obj.position.x-scene.playerMesh.position.x;
    const dy=part.position.y-1,dz=part.position.z+obj.position.z-scene.playerMesh.position.z;
    const overlap=Math.hypot(view[0]*dx+view[4]*dy+view[8]*dz,view[1]*dx+view[5]*dy+view[9]*dz);
    const clear=T.MathUtils.smoothstep(overlap,.4,1.22);
    part.scale.setScalar((.48+.044*trigger)*life*(.22+.78*clear));
    // Face the camera so the instrument silhouettes stay readable at game scale.
    part.quaternion.copy(scene.camera.quaternion);
    if (!soft) part.rotateZ(.12*Math.sin(time*2+i));
  }
}
