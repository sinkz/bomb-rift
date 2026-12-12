import * as THREE from 'three';
import { stagePiece } from './stage-props.js';
import { concertCostume, PlayingArm } from './stage-rig.js';

const {sin,cos,PI}=Math;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const axisX=v(1,0,0),axisZ=v(0,0,1),axisY=v(0,1,0);
const q=new THREE.Quaternion();
const smooth=THREE.MathUtils.smoothstep;

function enamel(hero,windowCut,drive,pluck) {
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.27,fog:false});
  m.customProgramCacheKey=()=>pluck?'rift-stage-strings':'rift-stage-enamel';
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
    if (pluck) {
      shader.uniforms.pluck=pluck;
      shader.vertexShader='varying vec2 thread;\n'+shader.vertexShader
        .replace('radiance=emission;','thread=vec2(position.y,emission<0.?sign(position.x):0.);radiance=abs(emission);');
      shader.fragmentShader='uniform vec4 pluck; varying vec2 thread;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
          vec2 note=thread.y<0.?pluck.xz:pluck.yw;
          float shimmer=1.-smoothstep(.015,.135+.232*note.y,abs(thread.x-note.x));
          outgoingLight+=abs(thread.y)*vec3(.68,1.,.84)*shimmer*(.24+note.y*2.);
          #include <opaque_fragment>`);
    }
  };
  return m;
}

function accent(joint,axis,radians) {
  if (joint) joint.quaternion.premultiply(q.setFromAxisAngle(axis,radians));
}

const offset=v();
export class StagePerformance {
  constructor(actor,hero,windowCut) {
    this.key=actor.key;
    this.drive={value:0};
    this.pluck=actor.key==='nyxara'?{value:new THREE.Vector4()}:null;
    this.material=enamel(hero,windowCut,this.drive,this.pluck);
    this.root=new THREE.Group();
    this.root.name='concert';
    this.root.position.y=-1.3;
    this.costume=concertCostume(actor.model);
    this.bones={};
    this.saved=[];
    actor.model.traverse(joint=>{
      if (!joint.isBone || !/^(torso|head)$/.test(joint.name)) return;
      this.bones[joint.name]=joint;
      this.saved.push([joint,joint.quaternion.clone()]);
    });
    this.parts=[];
    this.arms=[];
    const add=(key,x=0,y=0,z=0,parent=this.root)=>{
      const mesh=stagePiece(key,this.material);
      parent.add(mesh);
      mesh.position.set(x,y,z);
      return mesh;
    };
    const {key,root,material}=this;
    const main=key==='nyxara'?add('harp'):key==='vulkar'?add('guitar'):null;
    if (main) this.parts.push(main);
    for (const side of [-1,1]) {
      let prop=main;
      if(key==='vulkar') {
        const cabinet=add('cabinet',side*1.729,1.53,-.86);
        cabinet.rotation.set(-.16,side*.28,-side*.113);
        this.parts.push(cabinet);
      } else if(key==='morthos') {
        prop=add('bell');
        this.parts.push(prop);
      } else if(key==='briarok') {
        prop=add('tom',side*1.14,.54,1.758);
        prop.rotation.set(.19,side*.119,-side*.089,'YXZ');
        this.parts.push(prop);
      } else if(key==='fulgra') {
        prop=add('deck',side*1.154,.604,2.115);
        prop.rotation.x=.166;
        prop.disc=add('vinyl',0,0,-.062,prop);
        this.parts.push(prop);
      } else if(key==='nivor') {
        prop=add('keyboard',side*1.22,.598,1.587);
        prop.rotation.set(.151,-side*.126,-side*.057,'YXZ');
        prop.chord=add('chord',0,0,0,prop);
        add('windChest').scale.x=side;
        prop.pipes=[];
        for(let i=0;i<4;i++){
          const pipe=add('pipe',side*(1.741+.196*i),0,-1.526+i*.643);
          pipe.rotation.z=-side*(.06+i*.033);
          prop.pipes.push(pipe);
        }
        this.parts.push(prop);
      }
      this.arms.push(new PlayingArm(key,side,root,prop,material));
    }
    if (key==='fulgra') add('mixer',0,.626,2.119).rotation.x=.166;
  }
  restore() {
    if (!this.active) return;
    for (const [bone,prior] of this.saved) bone.quaternion.copy(prior);
  }
  stop() {
    if (!this.active) return;
    this.restore();
    this.unmount();
  }
  unmount() {
    this.costume(false);
    this.root.removeFromParent();
    this.active=false;
  }
  perform(pose,soft) {
    if (!pose) {
      if (this.active) this.unmount();
      return;
    }
    const {torso,head}=this.bones;
    const {root,parts,arms,key}=this;
    if (!torso) return;
    if (!this.active) {
      this.costume(true);
      torso.add(root);
      this.active=true;
    }
    for(const [bone,prior] of this.saved) prior.copy(bone.quaternion);
    const u=soft?1:smooth(pose.time,0,.245);
    const pulse=soft?.18:pose.pulse, swing=soft?0:pose.swing;
    const beat=soft?1:pose.beats, hit=soft?.08:pose.attack;
    const w=beat*PI;
    // Reveal with light rather than scaling the hands through the torso.
    this.drive.value=.14+.84*pulse+.45*hit+1.32*(1-u);
    accent(torso,axisZ,(key==='nyxara'?.079:.046)*swing*u);
    accent(torso,axisY,.075*sin(w*.5)*u);
    accent(torso,axisX,(-.045+.068*pulse)*u);
    accent(head,axisX,(-.137+.218*hit+(key==='vulkar'?.086:.028)*cos(w*2))*u);
    accent(head,axisY,.136*sin(w*.5)*u);

    if(key==='vulkar') {
      const guitar=parts[0];
      guitar.position.set(-.688,1.528+.038*swing,1.198);
      guitar.rotation.set(-.083,-.031,.284+.041*swing+.049*pulse,'ZXY');
      arms[0].hand.position.set(.036+.027*sin(w),-.015+.091*cos(w*2)-.043*hit,0);
      arms[1].hand.position.set(1.691+.186*sin(.5*w)+.061*hit,0,0);
      for(let j=1;j<parts.length;j++) {
        const a=parts[j];
        a.position.y=1.57+.102*pulse;
        a.scale.set(1+.061*pulse,1+.099*pulse,1);
      }
    } else if(key==='nyxara') {
      const harp=parts[0];
      harp.position.set(.015,1.245+.026*swing,1.134);
      harp.rotation.set(-.034,.041*sin(w*.5),-.033+.038*swing);
      // Pivot about the index pad on the string. The middle finger can
      // lift off the next string while the wrist rises on the upstroke.
      const notes=this.pluck.value;
      for (const {side,hand} of arms) {
        const left=side<0;
        const y=left?.204+.128*sin(w)-.046*hit:.357+.16*cos(w*.5)+.069*hit;
        const force=soft?0:hit*(left?.5+.5*cos(w):.5-.5*cos(w));
        const curl=soft?0:.077*(1+side*sin(w*2))+.1*force;
        hand.rotation.x=curl;
        hand.position.set(side*.21,y-.048*sin(curl),-.0497+.048*cos(curl));
        notes.setComponent(left?0:1,y);
        notes.setComponent(left?2:3,force);
      }
    } else {
      for(let i=0;i<2;i++){
        const arm=arms[i],{side,hand}=arm;
        const strike=soft?.14:Math.max(0,cos(w+PI*i))**2;
        const instrument=parts[i];
        if(key==='morthos') {
          hand.position.set(0,.76,0);
          instrument.rotation.set(-.048-.65*strike,side*.18,side*(.081+.109*strike));
          // Swing the bell about the handle, with the clapper clear of the arm.
          instrument.position.set(side*(1.185+.072*strike),1.79-.215*strike,1.18+.116*strike);
          instrument.position.sub(offset.copy(hand.position).applyQuaternion(instrument.quaternion));
        } else if(key==='briarok') {
          // Keep the fingertips planted while the heel of the paw rebounds.
          instrument.position.y=.658-.044*strike;
          hand.rotation.x=.166+.259*(1-strike);
          hand.position.set(0,.377+.182*sin(hand.rotation.x),.071);
        } else if(key==='fulgra') {
          const travel=.46*sin(w*2+i*PI)+.166*swing;
          instrument.disc.rotation.y=side*(w*.934+.822*sin(w*2));
          hand.position.set(-side*.377*cos(travel),.188,-.062+.377*sin(travel));
          hand.rotation.y=side*travel;
        } else if(key==='nivor') {
          if(!i) accent(head,axisX,(-.146-.122*pulse)*u);
          instrument.chord.position.y=-.031*strike;
          hand.position.set(0,.186+instrument.chord.position.y,.259);
          for (let j=0;j<4;j++) {
            const pipe=instrument.pipes[j];
            const h=2.784-j*.373+.245*cos(w*.5+(i*4+j)*1.12)+.21*pulse;
            pipe.position.y=.51+h*.5;
            pipe.scale.y=h;
          }
        }
      }
    }
    for(const arm of arms) arm.solve();
  }
  dispose() { this.stop(); this.material.dispose(); }
}
