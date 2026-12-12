import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Each moving part is drawn once into a single indexed mesh. All positions
// are local to the pivot. No files, textures or pre-existing assets are read.
export const PI=Math.PI,TAU=Math.PI*2,signs=[-1,1],tag=s=>s<0?'L':'R';
export const V=([x=0,y=0,z=0]=[])=>new T.Vector3(x,y,z);
export const up=new T.Vector3(0,1,0),front=new T.Vector3(0,0,1);
export const zero=[0,0,0],identity=[1,1,1],horizontal=[PI/2,0,0];
export const neon=color=>({color,finish:1}),metal=color=>({color,finish:2});
export const midnight=0x111126,ink=0x08071d,cream=0xffefba,snow=0xfaeeff;
export const polar=(r,a,z=0)=>[Math.cos(a)*r,Math.sin(a)*r,z];
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function star(tips,outer,inner,shift=PI/2){
  return Array.from({length:tips*2},(_,i)=>polar(i%2?inner:outer,shift+i*PI/tips));
}
export const quat=q=>q?.isQuaternion?q:new T.Quaternion().setFromEuler(new T.Euler(...q));
const axis=([x,y,z])=>new T.Vector3(x,y,z);
const finishes=[
  new T.MeshStandardMaterial({name:'Bubble enamel',vertexColors:true,metalness:.065,roughness:.54}),
  new T.MeshBasicMaterial({name:'Neon',vertexColors:true,toneMapped:false}),
  new T.MeshStandardMaterial({name:'Chrome',vertexColors:true,metalness:.49,roughness:.31}),
];
const shared=new Map();
function cached(key,make){
  if(!shared.has(key))shared.set(key,make());
  return shared.get(key);
}
const pos=new T.Vector3(),normal=new T.Vector3(),matrix=new T.Matrix4(),nm=new T.Matrix3();
export class Piece extends T.Group {
  constructor(name,parent,at=zero){
    super();
    this.name=name;
    this.position.fromArray(at);
    if(parent)parent.add(this);
    this.buffer={p:[],n:[],c:[],faces:[[],[],[]]};
  }
  child(name,at){return new Piece(name,this,at);}
  emit(geometry,tint,at=zero,rot=zero,scale=identity){
    const {p,n,c,faces}=this.buffer;
    const {position,normal:norm}=geometry.attributes;
    const color=new T.Color(tint.color??tint);
    matrix.compose(axis(at),quat(rot),axis(scale));
    nm.getNormalMatrix(matrix);
    const first=p.length/3;
    const indices=faces[tint.finish??0];
    const brightness=tint.finish===1?1:.98;
    for(let i=0;i<position.count;i++){
      pos.fromBufferAttribute(position,i).applyMatrix4(matrix);
      normal.fromBufferAttribute(norm,i).applyNormalMatrix(nm);
      p.push(pos.x,pos.y,pos.z);n.push(normal.x,normal.y,normal.z);
      const gain=brightness*(tint.finish===1?1:1+.117*normal.y);
      c.push(Math.min(1,color.r*gain),Math.min(1,color.g*gain),Math.min(1,color.b*gain));
    }
    const idx=geometry.index?.array;
    if(idx){for(const k of idx)indices.push(first+k);}
    else{for(let i=0;i<position.count;i++)indices.push(first+i);}
    return this;
  }
  ball(c,at,scale,rot=zero,n=14){
    const g=cached('orb'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.61)));
    return this.emit(g,c,at,rot,typeof scale==='number'?[scale,scale,scale]:scale);
  }
  jewel(c,at,scale,rot=zero){
    return this.emit(cached('gem',()=>new T.OctahedronGeometry(1)),c,at,rot,scale);
  }
  box(c,at,dimensions,rot=zero,round=0){
    // All box dimensions are full lengths.
    const g=round?cached('round'+round,()=>new RoundedBoxGeometry(1,1,1,1,round)):
      cached('box',()=>new T.BoxGeometry());
    return this.emit(g,c,at,rot,dimensions);
  }
  rod(c,a,b,r,tip=r,facets=12){
    const delta=V(b).sub(V(a)),h=delta.length();
    const q=new T.Quaternion().setFromUnitVectors(up,delta.normalize());
    const k=tip/r;
    const g=cached('tube'+facets+'/'+k,()=>new T.CylinderGeometry(k,1,1,facets));
    return this.emit(g,c,mix(a,b,.5),q,[r,h,r]);
  }
  ring(c,at,r,t,rot=zero,n=28,arc=TAU){
    const k=t/r;
    const g=cached('ring'+k+'/'+arc+'/'+n,()=>new T.TorusGeometry(1,k,7,n,arc));
    return this.emit(g,c,at,rot,[r,r,r]);
  }
  // Rounded silhouettes cut from 2D profile drawings. Bevels add highlights
  // on the rim, including on the back of an instrument.
  cut(c,at,points,width=.09,rot=zero,bevel=.012){
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const g=new T.ExtrudeGeometry(shape,{steps:1,depth:width,bevelEnabled:bevel>0,
      bevelSegments:1,bevelThickness:bevel,bevelSize:bevel,curveSegments:4});
    g.translate(0,0,-width/2);
    return this.emit(g,c,at,rot);
  }
  pipe(c,path,radius,n=8,samples=10){
    return this.emit(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(V)),samples,radius,n),c);
  }
  // Smooth tapered crest, through a series of [x,y,z,radius] knots.
  plume(c,path,ratio=1,ref=[0,0,1],n=10,samples=10){
    const spline=new T.CatmullRomCurve3(path.map(V));
    const v=[],ix=[];
    let guide=V(ref);
    for(let k=0;k<=samples;k++){
      const u=k/samples,d=spline.getTangent(u),o=spline.getPoint(u);
      let lateral=guide.clone().cross(d);
      if(lateral.lengthSq()<.0001)lateral=new T.Vector3(1,0,0).cross(d);
      lateral.normalize();
      guide=d.clone().cross(lateral).normalize();
      const t=u*(path.length-1),j=Math.min(path.length-2,Math.floor(t));
      const r=Math.max(.0001,T.MathUtils.lerp(path[j][3],path[j+1][3],t-j));
      for(let l=0;l<n;l++){
        const a=TAU*l/n;
        const p=o.clone().addScaledVector(lateral,r*Math.cos(a)).addScaledVector(guide,r*ratio*Math.sin(a));
        v.push(p.x,p.y,p.z);
        const i=k*n+l,h=k*n+(l+1)%n;
        if(k)ix.push(i-n,h-n,h,h,i,i-n);
      }
    }
    const last=samples*n;
    for(let j=1;j<n-1;j++)ix.push(0,j+1,j,last,last+j,last+j+1);
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geom.setIndex(ix);geom.computeVertexNormals();
    return this.emit(geom,c);
  }
  seal(){
    for(const child of this.children)child.seal();
    const {p,n,c,faces}=this.buffer;
    this.buffer=null;
    if(!p.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    const all=[],materials=[];
    for(const [k,values] of faces.entries()){
      if(!values.length)continue;
      g.addGroup(all.length,values.length,materials.length);
      materials.push(finishes[k]);
      for(const f of values)all.push(f);
    }
    g.setIndex(all);
    const part=new T.Mesh(g,materials.length===1?materials[0]:materials);
    part.name=this.name;
    part.castShadow=true;
    this.name+='Pivot';
    this.add(part);
  }
}
