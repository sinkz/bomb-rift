import * as THREE from 'three';
import { lumeFlower } from './cast.js';

// The forge binds triangles to a single joint. Classify the bind pose once,
// before animation. The attribute lives on each clone's own dress geometry,
// never on the shared GLB or the visitor's real clothes.
const washes=new WeakMap();
function regions(part) {
  const {position,skinIndex,color}=part.geometry.attributes;
  const cached=washes.get(position);
  if (cached) return cached;
  const masks=new Float32Array(position.count*3);
  const lacquer=part.material.name==='Lacquer';
  for(let i=0;i<position.count;i++) {
    const bone=part.skeleton.bones[skinIndex.getX(i)].name;
    const y=position.getY(i);
    const face=bone==='Helmet' && position.getZ(i)>.438 && Math.abs(position.getX(i))<.325 && y>.81 && y<1.2;
    const light=bone==='Gaze'||bone==='Brows'||bone==='Antenna' && y>1.55;
    const scarf=bone==='Scarf'||bone.startsWith('Tail')||bone==='Jacket' && lacquer;
    const value=color.getX(i)*.3+color.getY(i)*.55+color.getZ(i)*.15;
    masks[3*i]=face ? 0 : .21+.72*Math.sqrt(value);
    masks[3*i+1]=light ? 1 : face ? -1 : 0;
    masks[3*i+2]=scarf?1:0;
  }
  const attr=new THREE.BufferAttribute(masks,3);
  washes.set(position,attr);
  return attr;
}

const vertexShader=`
  #include <common>
  #include <skinning_pars_vertex>
  attribute vec3 wash;
  varying vec3 paint;
  varying vec3 lightNormal;
  varying float height;
  void main() {
    #include <skinbase_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    paint=wash;
    lightNormal=normalize(normalMatrix*objectNormal);
    height=transformed.y;
    #include <project_vertex>
  }
`;
const fragmentShader=`
  uniform vec3 tint;
  uniform vec3 ribbon;
  uniform float clock;
  varying vec3 paint;
  varying vec3 lightNormal;
  varying float height;
  void main() {
    vec3 N=normalize(lightNormal);
    float rim=pow(1.-clamp(abs(N.z),0.,1.),2.35);
    float key=dot(N,normalize(vec3(-.55,.72,.62)))*.46+.54;
    float wave=pow(max(0.,cos(height*3.6-clock*1.73)),8.);
    vec3 deep=vec3(.008,.017,.087);
    vec3 body=mix(deep,tint,paint.r*(key*.93+wave*.16));
    body+=tint*(rim*.78+.031)+vec3(.63,.97,1.)*rim*.76;
    body+=vec3(.19,.31,.34)*pow(max(0.,key),14.)*paint.r;
    body=mix(body,ribbon*(.56+.68*key)+rim*.35,paint.b);
    body=mix(body,deep*.46+tint*.009,max(0.,-paint.g));
    body=mix(body,vec3(.93,1.,1.),max(0.,paint.g));
    gl_FragColor=vec4(body,1.);
    #include <colorspace_fragment>
  }
`;

// Draw a solid, depth-tested figure. Its final transparency is composited
// once, so the hidden face of the helmet never shines through the visor.
export function dressEcho(hero,sister=false) {
  const pose=hero.userData.pose;
  const uniforms={tint:{value:new THREE.Color()},ribbon:{value:new THREE.Color()},clock:{value:0}};
  const paint=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,toneMapped:false});
  if (pose.native) {
    pose.model.traverse(part=>{
      if (!part.isSkinnedMesh) return;
      if (part.name==='guardian-ink') {part.visible=false;return;}
      part.geometry.setAttribute('wash',regions(part));
      part.material=paint;
    });
    if(sister) {
      const pin=lumeFlower();
      pin.position.set(-.304,.206,.37);
      pin.rotation.y=-.51;
      pin.scale.setScalar(1.36);
      pose.head.add(pin);
    }
  }
  return (frame,time)=>{
    uniforms.tint.value.set(frame.tint);
    uniforms.ribbon.value.set(frame.scarf);
    uniforms.clock.value=time;
    if (!pose.native) pose.suit.color.set(frame.tint);
  };
}
