import * as THREE from 'three';
import { SOLOS } from './solo-score.js';

const vert=`
  varying vec2 p;
  void main(){
    p=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const frag=`
  varying vec2 p;
  uniform float progress;
  uniform vec3 ink;
  uniform vec3 accent;
  uniform float teeth;
  float band(float r, float w){return 1.-smoothstep(.0,w,abs(r));}
  void main(){
    float r=length(p);
    if (r>.99) discard;
    float t=progress*6.2831853;
    float a=atan(p.y,p.x+.0001);
    float arc=sin(teeth*a-t*3.+r*11.);
    float d=r-.7+.016*arc;
    float edge=band(d,.022)+.45*band(d-.102,.011);
    float dots=smoothstep(.1,.3,sin(a*teeth*5.+2.*t));
    float markings=band(d-.056,.026)*dots+band(d+.055,.012)*smoothstep(-.3,.9,cos(3.*a-t));
    float spiral=pow(.5+.5*sin(a*teeth+26.*pow(r,.75)-t*5.),7.);
    float stars=pow(.5+.5*cos(a*teeth*3.+t*4.),9.)*band(d+.011,.104);
    vec3 voidColor=vec3(.011,.004,.041);
    vec3 color=voidColor+ink*(.19*spiral+.095)*r;
    color+=ink*(.74*band(d,.18)+.58*markings+1.13*stars);
    color+=mix(accent,vec3(1.),.36)*edge*1.38;
    float alpha=max(1.-smoothstep(.62,.76,r),1.-smoothstep(.01,.26,d));
    gl_FragColor=vec4(color,alpha);
  }`;

const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const {sin,cos,PI}=Math;

// One surface below the feet and world-specific shapes drawn from the same
// instance pools as the spells. Timing belongs to the 3.2 s Escape clip.
export class RiftExit {
  constructor(parent) {
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
      vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,
      uniforms:{progress:{value:0},ink:{value:new THREE.Color()},accent:{value:new THREE.Color()},teeth:{value:6}},
    }));
    this.mesh.name='retreat-gate';
    this.mesh.rotation.x=-PI/2;
    this.mesh.visible=false;
    this.mesh.renderOrder=1;
    parent.add(this.mesh);
  }
  frame(scene,f) {
    const {game:g,reducedMotion:soft,quality}=scene;
    const b=g.boss, exit=g.transition;
    const mesh=this.mesh;
    if (!b || exit?.kind!=='flee') { mesh.visible=false; return; }
    const u=clamp(1-exit.timer/exit.duration);
    const world=g.biome.id, score=SOLOS[world], color=score.color, light=score.light;
    const x=b.x,z=b.z;
    const charge=ease((u-.024)/.281);
    const closing=ease((u-.698)/.164);
    const size=charge*(1-closing);
    const [mx,mz]=scene.at(x,z);
    mesh.visible=size>.004;
    mesh.position.set(mx,.094,mz);
    mesh.scale.setScalar(soft?3.45:6.66*size);
    const v=mesh.material.uniforms;
    v.progress.value=soft ? .4 : u;
    v.ink.value.setHex(color); v.accent.value.setHex(light);
    const count=v.teeth.value=[8,5,3,7,4,6][g.stage.worldIndex];
    if (soft) return;
    const spiral=world==='abyss'||world==='storm';
    const height=(world==='garden'?1.51:3.96)*sin(PI*clamp((u-.113)/.744));
    const t=PI*u*(spiral?5:2);
    if (size>.004) {
      // Three-dimensional arcs, with gaps in front of the face.
      for(let i=0;i<count;i++) {
        const seed=2*PI*i/count+t;
        const r=2.11*size;
        const steps=quality?11:6;
        let px=x+cos(seed)*r,pz=z+sin(seed)*r,h=.129;
        for (let j=1;j<=steps;j++) {
          const k=j/steps;
          const a=seed+k*(spiral?1.98:.86);
          const radius=r*(1-.27*k-.53*k*closing);
          const nx=x+radius*cos(a),nz=z+radius*sin(a);
          const nh=.125+height*k*(.64+.24*cos(i*18+4*t))*size;
          const width=(1-.73*k)*size*(k<.25 ? .094 : .066);
          if ((cos(a)+1.5*sin(a))<1.14 || k<.29)
            f.line(px,h,pz,nx,nh,nz,width,j===steps?light:color);
          px=nx;pz=nz;h=nh;
        }
        const angle=seed+t*.336;
        const bx=x+r*cos(angle)*1.27,bz=z+r*sin(angle)*1.27;
        const bloom=(.54+.46*sin(4*t+i))*size;
        if(world==='frost'){
          f.piece('gem',bx,.62*bloom,bz,.43*size,2.15*bloom,.41*size,color,.17,-angle);
          f.piece('gem',bx+.147,.78*bloom,bz,.17*size,1.18*bloom,.13*size,light,.27,-angle);
        } else if (world==='garden') {
          for(let j=0;j<3;j++) f.piece('gem',bx,.38+bloom*.58,bz,.31*size,.84*size,.224*size,
            j===1?color:light,1.05,-angle+j*2+t,1.17);
        } else if (world==='ruins') {
          f.piece('bar',bx,.44+bloom,bz,.36*size,.36*size,.12*size,light,0,-angle,PI/4);
          f.piece('gem',bx,.44+bloom,bz,.32*size,.92*size,.36*size,color,0,-angle);
        } else if (world==='storm') {
          f.line(bx,.14,bz,px,h,pz,.084*size,light);
          f.line(px,h,pz,x,1.7+height*.38,z,.054*size,color,true);
        } else {
          f.piece('gem',bx,.33+1.41*bloom,bz,.25*size,1.67*bloom,.25*size,i%2?light:color,
            world==='forge' ? .41 : 1.18,-angle+t*.15,.42);
        }
      }
    }
    const star=sin(PI*clamp((u-.755)/.206));
    if (star>.001) {
      for(let j=0;j<8;j++){
        const angle=j*PI/4+.583;
        const sy=sin(angle),sx=cos(angle),k=(j%2 ? .95 : 2.17)*star;
        f.line(x,1.48,z,x+k*sx,1.48+sy*k,z-k*sx*.66,.24*star,j%2?color:light,true);
      }
    }
  }
}
