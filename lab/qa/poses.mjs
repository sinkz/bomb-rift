// Inspect real post-animation vertices, including rigid weights and hidden layers.
// Usage from repo root: node lab/qa/poses.mjs cpp [--sample 48] [--dump]
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { Vector3,Matrix4 } from 'three';
import { loadSculpture, nativeFigure } from '../actors.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CHAMPION_KEYS } from '../../src/champions.js';
import { ENEMY_NAMES } from '../../src/campaign.js';
import { cast,takes,duration,arenaOnly } from '../catalog.js';

const argv=process.argv.slice(2);
const side=argv[0]||'cpp';
const option=(name,def)=>argv.includes(name)?argv[argv.indexOf(name)+1]:def;
const samples=+option('--sample',24);
const dump=argv.includes('--dump');
const framing=argv.includes('--framing');
const out='shots/cpp26/qa';
const number=x=>Math.round(x*100000)/100000;
const bytes=async path=>{
  const raw=await readFile(path.startsWith('guardian')?'public/'+path:path);
  return raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
};
const pointsFor=root=>{
  const map=new Map(),unit=new Matrix4();
  root.updateMatrixWorld(true);
  root.traverseVisible(o=>{
    if(!o.isMesh||o.name==='guardian-ink'||Math.abs(o.matrixWorld.determinant())<1e-7)return;
    const {position,skinIndex,skinWeight}=o.geometry.attributes,idx=o.geometry.index;
    const count=idx?idx.count:position.count;
    for(let j=0;j<count;j+=3){
      const at=k=>idx?idx.getX(j+k):j+k;
      const b=skinIndex?skinIndex.getX(at(0)):0;
      const bone=o.skeleton?.bones[b];
      if(bone&&Math.abs(bone.matrixWorld.determinant())<1e-7)continue;
      const key=bone??o;
      let piece=map.get(key);
      if(!piece){
        const convert=bone?()=>unit.multiplyMatrices(bone.matrixWorld,o.skeleton.boneInverses[b]).multiply(o.bindMatrix):()=>o.matrixWorld;
        piece={convert,name:key.name,xyz:[],tri:[],seen:new Map()};map.set(key,piece);
      }
      const face=[];
      for(let k=0;k<3;k++){
        const idx=at(k);
        if(skinIndex){
          assert.equal(skinIndex.getX(idx),b);
          assert.equal(skinWeight.getX(idx),1);
        }
        const point=[position.getX(idx),position.getY(idx),position.getZ(idx)];
        const tag=point.map(number).join('/');
        if(!piece.seen.has(tag)){
          piece.seen.set(tag,piece.xyz.length);
          piece.xyz.push(point);
        }
        face.push(piece.seen.get(tag));
      }
      if(new Set(face).size===3)piece.tri.push(face);
    }
  });
  return Array.from(map.values());
};
const spec={};
const envelopes={};
// Retain only support points in the main viewing directions. The viewer
// can then fit the entire animated silhouette without bounds jitter.
function supportPoints(){
  const dirs=[];
  for(let i=-2;i<=2;i++){
    const pitch=i*Math.PI/8;
    for(let j=0;j<16;j++){
      const yaw=j*Math.PI/8;
      dirs.push({u:Math.sin(yaw)*Math.cos(pitch),v:Math.sin(pitch),w:Math.cos(yaw)*Math.cos(pitch),hi:-Infinity});
    }
  }
  for(const v of [-1,1])dirs.push({u:0,v,w:0,hi:-Infinity});
  return {
    add(x,y,z){
      for(const axis of dirs){
        const d=axis.u*x+axis.v*y+axis.w*z;
        if(d>axis.hi){axis.hi=d;axis.x=x;axis.y=y;axis.z=z;}
      }
    },
    finish(){
      const unique=new Map();
      for(const {x,y,z} of dirs){
        const point=[x,y,z].map(a=>Math.round(1000*a));
        unique.set(point.join('/'),point);
      }
      return Array.from(unique.values()).flat();
    }
  };
}
const vector=new Vector3();
await mkdir(out,{recursive:true});
const keys={minis:Object.values(CHAMPION_KEYS),hero:['spark'],horde:Object.keys(ENEMY_NAMES).filter(k=>k!=='sentinel')};
const roster=keys[side]?.map(key=>({key})) ?? cast;
for(const {key,index} of roster){
  if(option('--key',key)!==key)continue;
  const asset=keys[side]?await new GLTFLoader().parseAsync(await bytes('src/assets/cast/'+key+'.glb'),''):null;
  const figure=asset?nativeFigure(asset):side==='js'?(await import('../three/index.js')).makeFigure(index):await loadSculpture(index,side,bytes);
  const root=figure.root;
  // Accessory joints are collapsed in the distributed file. Exercise all
  // alternatives in one pass. The BVH tests compare them to moving limbs,
  // never to a mutually exclusive item occupying the same socket.
  if(side==='hero' && argv.includes('--wearables')) root.traverse(o=>{
    if(o.isBone && /^(Crest|Pack|Sole|Charm)/.test(o.name)) o.scale.setScalar(1);
  });
  const group=spec[key]={};
  envelopes[key]={};
  const clips=asset?asset.animations.map(a=>({id:a.name,time:a.duration})):takes;
  for(const {id,time} of clips){
    if(side==='old'&&arenaOnly(id))continue;
    if(option('--clip',id)!==id)continue;
    // Capture the geometry of the transient strike flourishes at impact.
    figure.sample(id,id==='Attack'?.56:0);
    const pieces=pointsFor(root);
    const hull=framing?supportPoints():null;
    assert(pieces.length);
    const frames=[];
    let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,zmin=Infinity,zmax=-Infinity,lowest='';
    const steps=argv.includes('--fps')?Math.ceil(Number(option('--fps',60))*(time||duration(id,index))):
      framing && arenaOnly(id) ? Math.ceil(time*60) : framing && id==='Solo' ? 83 : samples;
    for(let frame=0;frame<=steps;frame++){
      figure.sample(id,frame/steps);
      root.updateMatrixWorld(true);
      const mats=[];
      for(const {name,xyz,convert} of pieces){
        const m=convert();
        if(dump)mats.push(m.toArray().map(number));
        for(const pt of xyz){
          const {x,y,z}=vector.fromArray(pt).applyMatrix4(m);
          if(hull)hull.add(x,y,z);
          xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);
          if(y<ymin){ymin=y;lowest=name+'@'+frame;}
          ymax=Math.max(ymax,y);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);
        }
      }
      if(dump)frames.push(mats);
    }
    const bounds=[xmin,xmax,ymin,ymax,zmin,zmax].map(number);
    assert(bounds.every(Number.isFinite));
    if(side!=='old')assert(ymin>-.009,key+' '+id+' under the floor at '+lowest+' / '+ymin);
    group[id]=bounds;
    if(hull)envelopes[key][id]=hull.finish();
    if(ymin<-.009||id==='Idle'||id==='Solo')console.log(key,id,bounds.join(' '),lowest);
    if(dump){
      const data={id,key,parts:pieces.map(({name,xyz,tri})=>({name,xyz:xyz.map(a=>a.map(number)),tri})),frames};
      await writeFile(out+'/'+side+'-'+key+'-'+id+'.json',JSON.stringify(data));
    }
  }
}
await writeFile(out+'/'+side+'-bounds.json',JSON.stringify(spec,null,2));
if(framing){
  assert(!argv.includes('--key')&&!argv.includes('--clip'),'Generate framing with the whole cast');
  await mkdir('lab/frames',{recursive:true});
  await writeFile('lab/frames/'+side+'.json',JSON.stringify(envelopes)+'\n');
}
