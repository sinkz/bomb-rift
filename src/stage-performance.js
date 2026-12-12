import * as THREE from 'three';
import { stagePiece } from './stage-props.js';

const {sin,cos,PI}=Math;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const axisX=v(1,0,0),axisZ=v(0,0,1),axisY=v(0,1,0);
const q=new THREE.Quaternion();
const smooth=THREE.MathUtils.smoothstep;

function enamel(hero,windowCut,drive) {
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.27,fog:false});
  m.customProgramCacheKey=()=>'rift-stage-enamel';
  m.onBeforeCompile=shader=>{
    windowCut(shader,hero);
    shader.uniforms.stageLevel=drive;
    shader.vertexShader='attribute float emission; varying float radiance;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nradiance=emission;');
    shader.fragmentShader='uniform float stageLevel; varying float radiance;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        outgoingLight += diffuseColor.rgb * (.24 + radiance * (.84 + stageLevel));
        outgoingLight += vec3(.43,.37,.62) * pow(1.-abs(normal.z),5.) * .53;
        #include <opaque_fragment>`);
  };
  return m;
}

// The skin is a rigid sculpture. Aim the gauntlet's shoulder-to-fist ray
// at a point in instrument space, then let the torso carry both together.
const direction=v(),target=v(),offset=v();
function reach(arm,x,y,z,weight) {
  direction.set(x,y,z).normalize();
  target.y-=1.30;
  target.sub(arm.position).normalize();
  q.setFromUnitVectors(direction,target);
  q.slerp(identity,1-weight);
  arm.quaternion.premultiply(q);
}
const identity=new THREE.Quaternion();
function accent(joint,axis,radians) {
  if (joint) joint.quaternion.premultiply(q.setFromAxisAngle(axis,radians));
}

export class StagePerformance {
  constructor(actor,hero,windowCut) {
    this.key=actor.key;
    this.drive={value:0};
    this.material=enamel(hero,windowCut,this.drive);
    this.root=new THREE.Group();
    this.root.name='concert';
    this.root.position.y=-1.3;
    this.bones={};
    this.saved=[];
    actor.model.traverse(joint=>{
      if (!joint.isBone || !/^(torso|arm[LR]|head|upper[LR]0|lower[LR]0)$/.test(joint.name)) return;
      this.bones[joint.name]=joint;
      this.saved.push([joint,joint.quaternion.clone()]);
    });
    this.parts=[];
    const add=(key,x=0,y=0,z=0)=>{
      const mesh=stagePiece(key,this.material);
      this.root.add(mesh); this.parts.push(mesh);
      mesh.position.set(x,y,z);
      return mesh;
    };
    switch(actor.key) {
      case 'vulkar':
        add('guitar');
        for(const side of [-1,1]) add('cabinet',side*1.67,1.53,-.74).rotation.set(-.18,side*.32,-side*.14);
        break;
      case 'morthos':
        for(const side of [-1,1]) add('bell',side*1.29,1.02,1.26);
        break;
      case 'nyxara':
        add('harp',.56,1.16,.84).rotation.set(-.19,-.08,-.093);
        break;
      case 'briarok':
        for(const side of [-1,1]) add('tom',side*1.21,.46,1.74).rotation.set(.25,side*.35,-side*.2,'YXZ');
        break;
      case 'fulgra':
        for(const side of [-1,1]) {
          const deck=add('deck',side*1.12,.71,1.68);
          deck.rotation.set(.23,-side*.085,side*.079);
          const vinyl=stagePiece('vinyl',this.material);
          vinyl.position.z=-.062;
          deck.add(vinyl);
        }
        add('mixer',0,.72,1.79).rotation.x=.23;
        break;
      case 'nivor':
        for(const side of [-1,1]) {
          for(let j=0;j<4;j++) add('pipe',side*(1.12+j*.37),0,-.65+j*.31).rotation.z=-side*(.08+j*.047);
          add('keyboard',side*1.67,.81,.56).rotation.set(.31,-side*.21,-side*.12);
        }
        break;
    }
  }
  restore() {
    if (!this.active) return;
    for (const [bone,prior] of this.saved) bone.quaternion.copy(prior);
  }
  stop() {
    this.restore();
    this.root.removeFromParent();
    this.active=false;
  }
  perform(pose,soft) {
    if (!pose) {
      if (this.active) { this.root.removeFromParent(); this.active=false; }
      return;
    }
    const {torso,head,armL,armR,upperL0,upperR0}=this.bones;
    const {root,parts}=this;
    if (!torso) return;
    if (!this.active) { torso.add(root); this.active=true; }
    for(const [bone,prior] of this.saved) prior.copy(bone.quaternion);
    const u=soft?1:smooth(pose.time,0,.245);
    const pulse=soft?.18:pose.pulse, swing=soft?0:pose.swing;
    const beat=soft?1:pose.beats, hit=soft?.08:pose.attack;
    const w=beat*PI;
    root.scale.setScalar(.001+.999*u);
    this.drive.value=.14+.84*pulse+.45*hit;
    const neck=this.key==='nyxara',furnace=this.key==='vulkar';
    accent(torso,axisZ,(neck?.106:.055)*swing*u);
    accent(torso,axisY,.083*sin(w*.5)*u);
    accent(torso,axisX,(-.064+.083*pulse)*u);
    accent(head,axisX,(-.137+.237*hit+(furnace?.089:.028)*cos(w*2))*u);
    accent(head,axisY,.136*sin(w*.5)*u);

    if(furnace) {
      const guitar=parts[0];
      guitar.position.set(-.79,1.315+.058*swing,1.047);
      guitar.rotation.set(-.32,.026,.352+.053*swing+.081*pulse,'ZXY');
      guitar.updateMatrix();
      // Picking hand crosses the strings. The opposite hand slides along
      // the fretboard when the riff changes position, never past the nut.
      target.set(.147,-.031+.17*cos(w*2)-.122*hit,.278).applyMatrix4(guitar.matrix);
      reach(armL,-.53,-1.22,.11,u);
      target.set(1.79+.21*sin(.5*w)+.067*hit,0,.275).applyMatrix4(guitar.matrix);
      reach(armR,.53,-1.22,.11,u);
      for(let j=1;j<parts.length;j++) {
        const a=parts[j];
        a.position.y=1.57+.12*pulse;
        a.scale.set(1+.061*pulse,1+.11*pulse,1);
      }
    } else if(neck) {
      // The left hand remains on the existing staff.
      const harp=parts[0];
      harp.rotation.z=-.092+.065*swing;
      harp.updateMatrix();
      target.set(.29+.34*sin(w*.5),.37+.229*cos(w),-.20).applyMatrix4(harp.matrix);
      reach(armR,.10,-.66,.12,u);
      accent(armL,axisZ,-.19*u);
    } else if(this.key==='nivor') {
      accent(head,axisX,(-.19-.17*pulse)*u);
      for (let j=0;j<8;j++) {
        const pipe=parts[j+Math.floor(j/4)],i=j%4;
        const h=2.44-i*.32+.44*cos(w*.5+j*1.12)+.33*pulse;
        pipe.position.y=1.08+h*.5;
        pipe.scale.y=h;
      }
    } else {
      for(let i=0;i<2;i++){
        const side=i?1:-1;
        const strike=soft?.14:Math.max(0,cos(w+PI*i))**2;
        const instrument=parts[i];
        if(this.key==='morthos') {
          const hand=i?armR:armL;
          accent(hand,axisX,(-1.59+.53*strike)*u);
          accent(hand,axisZ,side*.15*u);
          // Keep each bail inside the fist as the bell swings forward.
          instrument.rotation.x=-.04-.81*strike;
          instrument.rotation.z=side*(.13+.19*strike);
          target.set(side*.45,1.11,-.143).applyQuaternion(hand.quaternion).add(hand.position);
          target.y+=1.3;
          instrument.position.copy(target).sub(offset.set(0,.64,0).applyQuaternion(instrument.quaternion));
        } else {
          const upper=i?upperR0:upperL0;
          const turntable=this.key==='fulgra';
          accent(upper,axisX,(-.93+.38*strike)*u);
          accent(upper,axisZ,-side*(turntable?.23:.094)*u);
          if (turntable) {
            accent(upper,axisY,(.19*cos(w*2)+side*.074)*u);
            instrument.position.y=.61+.05*strike;
            instrument.children[0].rotation.y=side*(w*.93+.83*sin(w*2));
          } else {
            instrument.scale.y=1-.21*strike;
            instrument.position.y=.49-.087*strike;
          }
        }
      }
    }
  }
  dispose() { this.stop(); this.material.dispose(); }
}
