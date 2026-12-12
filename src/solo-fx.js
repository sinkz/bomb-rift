import * as THREE from 'three';
import { SOLOS, soloPose, soloTime } from './solo-score.js';

const {cos,sin}=Math;
const mint=0x54ffd5, white=0xfff6dc;
const vertexShader=`
varying vec2 v;
void main(){
  v=vec2(position.x,-position.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=`
varying vec2 v;
uniform vec3 tint, flare;
uniform float beat, radius, energy, cycles, still, tracking;
float ring(float d, float w){
  float aa=max(fwidth(d)*.73,.005);
  return 1.-smoothstep(w-aa,w+aa,abs(d));
}
void main(){
  float r=length(v);
  if(r>radius+.53) discard;
  float a=atan(v.y,v.x);
  float wave=sin(a*cycles+beat*1.16)*.65+sin(a*cycles*2.-beat*3.)*.35;
  float wobble=wave*(.064+energy*.104);
  float band=fract(beat*.5);
  float reach=mix(.48,radius,band);
  float ray=pow(.5+.5*cos(a*cycles*2.+.58*beat),7.);
  float inner=ring(r-reach-wobble,.023)*(1.-band);
  float outer=ring(r-radius-wobble,.026);
  float trail=ring(r-radius+.132+wobble*.5,.012)*.68;
  float bloom=.21*exp(-abs(r-reach-wobble)*5.)+.21*exp(-abs(r-radius)*6.);
  float strip=clamp((r-.53)/radius,0.,1.);
  vec3 color=tint*(bloom+outer*.71+trail+inner+ray*.17*strip);
  color+=flare*(inner*.77+outer*(.23+.41*ray)+.135*energy*bloom);
  if(tracking>.5){
    float lock=ring(r-.65,.033)*smoothstep(.31,.78,cos(a*4.+3.14159));
    color+=vec3(1.,.25,.28)*lock;
  }
  gl_FragColor=vec4(color, (1.-smoothstep(radius+.24,radius+.51,r))*(1.-still*.73));
}`;

// Sound travels above the seal and below the danger glyphs. Both are
// decorative: only the cells announced by the combat simulation can hurt.
export class SoundWaves {
  constructor(parent) {
    this.uniforms={
      tint:{value:new THREE.Color()},flare:{value:new THREE.Color()},
      beat:{value:0},radius:{value:0},energy:{value:0},cycles:{value:6},
      tracking:{value:0},still:{value:0},
    };
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(10.5,10.5),
      new THREE.ShaderMaterial({uniforms:this.uniforms,vertexShader,fragmentShader,
        blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
    this.mesh.name='solo-waves';
    this.mesh.visible=false;
    this.mesh.rotation.x=-Math.PI/2;
    this.mesh.renderOrder=2;
    parent.add(this.mesh);
  }
  frame(field,scene,cast) {
    const {game:g,reducedMotion:soft,quality}=scene;
    this.mesh.visible=!!cast?.solo;
    if (!this.mesh.visible) return;
    const {world,bar}=cast.solo, palette=SOLOS[world];
    const {origin,source}=cast;
    const p=soloPose(world,soloTime(cast));
    const u=this.uniforms;
    this.mesh.position.set(origin.x,.075,origin.z).add(field.group.position);
    u.tint.value.set(palette.color);
    u.flare.value.set(palette.light);
    u.cycles.value=[4,6,7,5,12,8][g.stage.worldIndex];
    u.beat.value=soft?1:p.beats;
    u.energy.value=soft?0:p.attack+.51*p.pulse;
    u.still.value=Number(soft);
    u.tracking.value=Number(bar>=2);
    u.radius.value=bar<2?(bar?4:2):bar===2?1.18:1.82;
    if (soft) return;
    equalizer(field,source,p,palette,quality);
    if (bar>=2) guide(field,source,origin,p,palette);
  }
}

// The orchestra spans the back of the stage so the front remains readable.
// Orient notes and bezels toward the fixed isometric camera.
function equalizer(f,{x,z},pose,palette,quality) {
  const {beats,pulse,attack}=pose;
  const {color,light}=palette;
  const n=quality?28:16;
  for (let j=0;j<n;j++) {
    const s=j/(n-1), a=2.91+s*2.42;
    const radius=2.04+.118*pulse;
    const px=x+cos(a)*radius,pz=z+sin(a)*radius;
    const band=sin(s*15+beats*2.65)**2*.76+cos(j*4.1+beats*1.5)**2*.38;
    const h=.217+band*(.66+pulse+.64*attack);
    f.piece('bar',px,h*.5+.17,pz,.115,h,.12,j%5?color:light,0,-a);
    f.piece('bar',px,h+.294,pz,.124,.088,.125,light,0,-a);
  }
  const notes=quality?6:3;
  for (let i=0;i<notes;i++) {
    const u=(i/notes+beats*.257)%1, side=i%2?1:-1;
    const r=side*(1.32+u*1.27+.17*sin(4*i+beats*1.3));
    const px=x+.832*r-.27,pz=z-.555*r-.4;
    const h=.87+u*2.18,scale=(.51+.22*pulse)*sin(Math.PI*u)**.62;
    const ink=i%3?light:white, w=scale*.093;
    f.piece('bar',px,h,pz,w,scale,w,ink,0,.588,-.157);
    f.piece('gem',px-.17*scale,h-.43*scale,pz+.112*scale,scale*.59,scale*.396,scale*.29,ink,0,.588,.36);
    f.piece('bar',px+.182*scale,h+.414*scale,pz-.12*scale,.376*scale,w*1.51,w,ink,0,.588,-.278);
  }
}

function guide(f,b,target,p,{light,color}) {
  const dx=target.x-b.x,dz=target.z-b.z,d=Math.hypot(dx,dz);
  if (d<1.5) return;
  // Three advancing groups of parallel ripples trace the lock. Player
  // movement no longer redirects this wave after the measure has begun.
  for(let i=0;i<3;i++) {
    const t=(p.beats*.5+i/3)%1;
    const x=b.x+t*dx,z=b.z+t*dz,h=.29+(1-t)*1.18+sin(t*Math.PI)*.68;
    const span=(.13+.31*t)/d;
    for(let k=0;k<2;k++) {
      const off=k*.16/d, size=(.036+.045*sin(t*Math.PI))*(k?.72:1);
      f.line(x+dz*span-dx*off,h,z-dx*span-dz*off,x-dz*span-dx*off,h,z+dx*span-dz*off,size,k?color:light);
    }
  }
}

export function releaseWave(f,e,u,quality) {
  const palette=SOLOS[e.world], color=e.reflected?mint:palette.color;
  const {x,z}=e.origin;
  const intensity=(1-u)**1.5;
  const radius=e.bar<2?(e.bar?4:2):1.27;
  // Small delay by distance makes a wave of light pass through the
  // actually struck cells, even when obstacles have interrupted a ring.
  if (!e.reflected) {
    for(const c of e.cells) {
      const a=Math.atan2(c.z-z,c.x-x);
      const t=Math.max(0,u-Math.hypot(c.x-x,c.z-z)*.017);
      const h=(.68+.71*sin(a*5+7)**2)*sin(Math.min(1,t*1.52)*Math.PI)**.76;
      for(let j=quality?-1:0;j<=(quality?1:0);j++) {
        const px=c.x+j*.211*cos(a)+t*.16*sin(a),pz=c.z+j*.211*sin(a)-t*.16*cos(a);
        const size=h*(j?.73:1.16);
        f.piece('bar',px,.11+size/2,pz,.147*intensity,size,.162*intensity,j?color:palette.light,0,-a);
        f.piece('gem',px,.16+size*(1+.51*t),pz,.145*intensity,.31*intensity,.145*intensity,j?palette.light:white,t,0,t*3);
      }
    }
  }
  f.polygon(x,.19,z,radius*(.56+.84*u),quality?50:24,0,.089*intensity,color);
  if (e.perfect) {
    const b=e.player;
    f.polygon(b.x,.46,b.z,.47+u,16,u,.075*intensity,mint);
    if (e.reflected) {
      for (let i=0;i<12;i++) {
        const t=Math.max(0,Math.min(1,u*2.35-i*.032));
        const px=b.x+(e.x-b.x)*t,pz=b.z+(e.z-b.z)*t;
        const size=.38*(1-i/14)*intensity;
        f.piece('gem',px,.92+sin(Math.PI*t)*1.43,pz,size,size*1.53,size,i%3?mint:white,0,u*14,t*3);
      }
    }
  }
}
