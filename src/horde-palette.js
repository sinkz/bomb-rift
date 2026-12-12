import * as T from 'three';
import { enamel } from './spark-finish.js';

// Each vertex from the C++ forge is attached to exactly one bone. Pack the
// material islands into a single index and keep the two lights as vertex data.
function join(parts) {
  const vertices=parts.reduce((n,o)=>n+o.geometry.attributes.position.count,0);
  const triangles=parts.reduce((n,o)=>n+o.geometry.index.count,0);
  const geometry=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(vertices*3),3);
  const normals=new T.BufferAttribute(new Float32Array(vertices*3),3);
  const paint=new T.BufferAttribute(new Uint16Array(vertices*3),3,true);
  const lamps=new T.BufferAttribute(new Uint8Array(vertices*3),3,true);
  const joints=new T.BufferAttribute(new Uint8Array(vertices),1);
  const index=new (vertices>65534?Uint32Array:Uint16Array)(triangles);
  let start=0,offset=0;
  for (const part of parts) {
    const {index:indices,attributes}=part.geometry;
    const {position,normal,color,skinIndex,skinWeight}=attributes;
    const {emissive}=part.material;
    for (let i=0;i<position.count;i++) {
      if (skinWeight.getX(i)!==1) throw Error('A horda precisa de articulações rígidas.');
      const j=start+i;
      xyz.setXYZ(j,position.getX(i),position.getY(i),position.getZ(i));
      normals.setXYZ(j,normal.getX(i),normal.getY(i),normal.getZ(i));
      paint.setXYZ(j,color.getX(i),color.getY(i),color.getZ(i));
      lamps.setXYZ(j,emissive.r,emissive.g,emissive.b);
      joints.setX(j,skinIndex.getX(i));
    }
    for (let i=0;i<indices.count;i++) index[offset++]=start+indices.getX(i);
    start+=position.count;
  }
  return geometry.setIndex(new T.BufferAttribute(index,1))
    .setAttribute('position',xyz).setAttribute('normal',normals)
    .setAttribute('color',paint).setAttribute('signal',lamps).setAttribute('joint',joints);
}

// Bake once at load. A row contains three RGBA texels per joint, including
// parent motion, inverse bind pose and non-uniform squash. Match the source
// key times exactly, including the final held key of Cast and Disguise.
export function bakeHorde({scene,animations}) {
  const parts=[];
  scene.traverse(o=>{ if (o.isSkinnedMesh) parts.push(o); });
  const {skeleton,bindMatrix}=parts[0];
  const {bones,boneInverses}=skeleton;
  const width=bones.length*3, clips={};
  let rows=0;
  for (const clip of animations) {
    const steps=Math.max(...clip.tracks.map(track=>track.times.length-1));
    clips[clip.name]={base:rows,steps,duration:clip.duration};
    rows+=steps+1;
  }
  const array=new Float32Array(width*rows*4);
  const matrix=new T.Matrix4();
  const mixer=new T.AnimationMixer(scene);
  const idleBounds=new T.Box3();
  let target=0;
  for (const clip of animations) {
    const {steps}=clips[clip.name];
    const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1);
    action.clampWhenFinished=true;
    action.play();
    for (let n=0;n<=steps;n++) {
      mixer.setTime(steps ? n/steps*clip.duration : 0);
      scene.updateMatrixWorld(true);
      // In bind pose the mimic has its lid down. Fit the open chest and
      // the floating spirits using the real rest pose seen in the book.
      if (clip.name==='Idle' && n===0) idleBounds.setFromObject(scene,true);
      for (let i=0;i<bones.length;i++) {
        const m=matrix.multiplyMatrices(bones[i].matrixWorld,boneInverses[i]).multiply(bindMatrix).elements;
        for (let r=0;r<3;r++) {
          array[target++]=m[r];
          array[target++]=m[r+4];
          array[target++]=m[r+8];
          array[target++]=m[r+12];
        }
      }
    }
    action.stop();
  }
  const texture=new T.DataTexture(array,width,rows,T.RGBAFormat,T.FloatType);
  texture.needsUpdate=true;
  return {texture,clips,idleBounds,geometry:join(parts)};
}

const shaderPose=`
  uniform highp sampler2D palette;
  attribute float joint;
  attribute vec4 pose;
  mat4 boneFrame(float row) {
    ivec2 uv=ivec2(int(joint)*3,int(row));
    return mat4(texelFetch(palette,uv,0),texelFetch(palette,uv+ivec2(1,0),0),
      texelFetch(palette,uv+ivec2(2,0),0),vec4(0.,0.,0.,1.));
  }
  mat4 animateJoint() {
    return boneFrame(pose.x)*(1.-pose.z)+boneFrame(pose.y)*pose.z;
  }
`;

// All eight species share a shader program. The shadow pass must use the
// same palette too, otherwise a jumping slime casts a motionless shadow.
export function hordeSurface(texture,mode='paint') {
  const painted=mode==='paint', outline=mode==='ink';
  const material=painted ? enamel(new T.MeshStandardMaterial({vertexColors:true,fog:false,metalness:.16})) :
    outline ? new T.MeshBasicMaterial({color:0x140e23,side:T.BackSide,toneMapped:false})
            : new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  const base=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'horde-'+mode;
  material.onBeforeCompile=(shader,renderer)=>{
    base.call(material,shader,renderer);
    shader.uniforms.palette={value:texture};
    shader.vertexShader=shaderPose+shader.vertexShader
      .replace('void main() {','void main() { mat4 deform=animateJoint();')
      .replace('#include <begin_vertex>',outline ?
        'vec3 transformed = (vec4(position + normal*.008,1.)*deform).xyz;' :
        'vec3 transformed = (vec4(position,1.)*deform).xyz;');
    if (!painted) return;
    // Cofactors give the inverse-transpose direction even when a lid closes.
    shader.vertexShader='attribute vec3 signal; varying vec4 vLight;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
        vec3 n0=deform[0].xyz, n1=deform[1].xyz, n2=deform[2].xyz;
        vec3 objectNormal=normalize(normal*mat3(cross(n1,n2),cross(n2,n0),cross(n0,n1)));
        vLight=vec4(signal,pose.w);
      `);
    shader.fragmentShader='varying vec4 vLight;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance+=vLight.rgb*(1.0+max(0.,vLight.w-1.));
        totalEmissiveRadiance+=vec3(1.55,.89,.51)*(vLight.w>1. ? 0. : max(0.,vLight.w));
        totalEmissiveRadiance+=vec3(.1,.36,.69)*max(0.,-vLight.w);
      `);
  };
  return material;
}
