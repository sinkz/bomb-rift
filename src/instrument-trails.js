import * as THREE from 'three';
import { SOLOS, soloTime } from './solo-score.js';

// Two pairs of points, in the real playing joints' local spaces. Sample
// AFTER animation and flight. A missed swing follows the instrument too.
const edges = {
  morthos: [['BellL',-.56,-.94,0,.47,-.94,0],['BellR',.56,-.94,0,-.47,-.94,0]],
  vulkar:  [['Phoenix',3.55,.23,.1,1.88,.08,.1],['Phoenix',-1.83,.95,0,-1.68,-.84,0]],
  nyxara:  [['Lyre',1.05,1.64,0,1,.37,0],['Lyre',-1.19,.31,0,-1,-.44,0]],
  briarok: [['BloomTomL',-.56,.3,0,.41,.3,0],['BloomTomR',.56,.3,0,-.41,.3,0]],
  fulgra:  [['ConsoleL',-.77,.17,.76,.32,.17,.76],['ConsoleR',.77,.17,.76,-.32,.17,.76]],
  nivor:   [['KeysL',-.93,.165,.52,.78,.165,.52],['KeysR',.93,.165,.52,-.78,.165,.52]],
};
const count=32,life=.215;
const vertexShader=`
  varying vec2 edge;
  void main(){
    edge=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`;
const fragmentShader=`
  uniform vec3 primary;
  uniform vec3 light;
  varying vec2 edge;
  void main(){
    float t=edge.x, y=edge.y;
    float rim=1.-smoothstep(.01,.093,y);
    float glint=(1.-smoothstep(.01,.056,abs(y-.18)))*.43;
    float envelope=smoothstep(.08,.87,t)*(1.-smoothstep(.91,1.,y));
    vec3 dye=mix(primary,light,rim*.91+glint)*(.57+.51*t);
    gl_FragColor=vec4(dye,(rim+.27*(1.-y)+glint)*envelope);
  }`;

export class InstrumentTrails {
  constructor(parent) {
    const geo=new THREE.BufferGeometry();
    for (const [name,dim] of [['position',3],['uv',2]]) {
      const attr=new THREE.BufferAttribute(new Float32Array(4*count*dim),dim);
      geo.setAttribute(name,attr.setUsage(THREE.DynamicDrawUsage));
    }
    const indices=[];
    for(let i=0;i<count-1;i++) for (const arm of [0,2]) {
      const j=i*4+arm; indices.push(j,j+1,j+4,j+4,j+1,j+5);
    }
    geo.setIndex(indices);
    this.times=new Float32Array(count);
    this.tip=new THREE.Vector3();
    this.mesh=new THREE.Mesh(geo,new THREE.ShaderMaterial({
      uniforms:{primary:{value:new THREE.Color()},light:{value:new THREE.Color()}},
      vertexShader,fragmentShader,side:THREE.DoubleSide,forceSinglePass:true,
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    }));
    this.mesh.name='instrument-edges';
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=4;
    parent.add(this.mesh);
    this.clear();
  }
  clear() {
    this.actor=this.ends=null;
    this.length=this.clock=0;
    this.note=-1;
    this.mesh.visible=false;
  }
  bind(actor,score) {
    this.clear();
    this.actor=actor;
    this.ends=edges[actor.key].map(([name,...offset])=>({
      bone:actor.model.getObjectByName(name),offset,
    }));
    this.mesh.material.uniforms.primary.value.setHex(score.color);
    this.mesh.material.uniforms.light.value.setHex(score.light);
  }
  frame(scene,actor,mark,dt) {
    const active=actor?.current?.getClip().name;
    if (!actor?.native || scene.reducedMotion || (active!=='Strike' && active!=='Solo')) {
      if (this.actor) this.clear();
      return;
    }
    const score=SOLOS[scene.game.biome.id];
    if (this.actor!==actor) this.bind(actor,score);
    if (!dt) return;
    if (active==='Solo') {
      this.length=0;
      this.mesh.visible=false;
      if (!mark?.solo) return;
      const slot=Math.floor(soloTime(mark)*score.bpm/15);
      if (this.note===slot || score.hits[(slot>>4)%2]?.[slot%16]!=='x') return;
      this.note=slot;
      const {bone,offset}=this.ends[(slot+(slot>>2))%2];
      const tip=bone.localToWorld(this.tip.fromArray(offset));
      const {width,height}=scene.game;
      scene.burst(tip.x+(width-1)/2,tip.z+(height-1)/2,score.light,3,1.65,
        {geo:'crystal',size:.78,lift:.94,y:tip.y,gravity:5});
      return;
    }
    this.note=-1;
    const t=actor.current.time;
    if (t<.46 || t>1.54) { this.mesh.visible=false; this.length=0; return; }
    this.clock+=dt;
    const geo=this.mesh.geometry, {position,uv}=geo.attributes;
    if (this.length && this.clock-this.times[0]<1/144) return;
    this.times.copyWithin(1,0,count-1);
    this.times[0]=this.clock;
    this.length=Math.min(this.length+1,count);
    while (this.length && this.clock-this.times[this.length-1]>life) this.length--;
    position.array.copyWithin(12,0,12*(count-1));
    for (let i=0;i<2;i++) {
      const {bone,offset}=this.ends[i];
      bone.updateWorldMatrix(true,false);
      for (let j=0;j<2;j++) {
        this.tip.fromArray(offset,3*j).applyMatrix4(bone.matrixWorld);
        position.setXYZ(i*2+j,this.tip.x,this.tip.y,this.tip.z);
      }
    }
    // The tail thins with age rather than frame count, including at 30 Hz.
    for (let i=0;i<this.length;i++) {
      const a=(1-(this.clock-this.times[i])/life)*Math.min(1,(1.54-t)/.2);
      for(let j=0;j<4;j++) uv.setXY(4*i+j,a,j%2);
    }
    position.needsUpdate=uv.needsUpdate=true;
    geo.setDrawRange(0,Math.max(0,this.length-1)*12);
    this.mesh.visible=this.length>1;
  }
}
