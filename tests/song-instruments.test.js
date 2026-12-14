import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3,OrthographicCamera,PointLight,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {bossKeyFor} from '../src/boss-models.js';
import {CHAPTERS,WORLDS} from '../src/story/script.js';
import {INSTRUMENTS,miniature,recital} from '../src/story/instruments.js';
import {Reliquary} from '../src/story/props.js';

async function read(path) {
  const bytes=await readFile(new URL('../'+path,import.meta.url));
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
}

function sculpture(scene) {
  const parts=new Map();
  scene.traverse(mesh=>{if (mesh.isSkinnedMesh) parts.set(mesh.material.name,mesh);});
  return parts;
}

function instrumentJoints(scene) {
  const names=new Set();
  function visit(node) {
    if (/^(Playing|Grip)/.test(node.name)) return;
    if (node.name!=='Recital') names.add(node.name);
    node.children.forEach(visit);
  }
  visit(scene.getObjectByName('Recital'));
  return names;
}

function compareFinish(stage,prop,joints) {
  const {index,attributes:a}=stage.geometry;
  const bone=(mesh,i)=>mesh.skeleton.bones[mesh.geometry.attributes.skinIndex.getX(i)].name;
  const indices=[];
  for(let i=0;i<index.count;i++) {
    const vertex=index.getX(i);
    if (joints.has(bone(stage,vertex))) indices.push(vertex);
  }
  if (!indices.length) return assert.equal(prop,undefined);
  assert.ok(prop,stage.material.name);
  for (const name of ['metalness','roughness','emissive','color']) {
    assert.deepEqual(prop.material[name],stage.material[name]);
  }
  const {index:faces,attributes:b}=prop.geometry;
  assert.equal(faces.count,indices.length);
  const seen=new Map();
  for(let i=0;i<indices.length;i++) {
    const stageIndex=indices[i],propIndex=faces.getX(i);
    if (seen.has(stageIndex)) {
      assert.equal(seen.get(stageIndex),propIndex);
      continue;
    }
    seen.set(stageIndex,propIndex);
    assert.equal(bone(stage,stageIndex),bone(prop,propIndex));
    assert.equal(b.skinWeight.getX(propIndex),1);
    for (const name of ['position','normal','color']) {
      for(let j=0;j<a[name].itemSize;j++) {
        assert.equal(b[name].getComponent(propIndex,j),a[name].getComponent(stageIndex,j));
      }
    }
  }
  assert.equal(b.position.count,seen.size);
}

for (const [i,world] of WORLDS.entries()) test(world+' shows the exact C++ solo instrument in the film and the orbit',async()=>{
  const id=CHAPTERS[world].cues[0].art;
  assert.equal(id,INSTRUMENTS[i]);
  const [arena,asset]=await Promise.all([
    read('lab/models/'+bossKeyFor(world)+'.glb'),read('src/assets/recital/'+id+'.glb')
  ]);
  assert.match(asset.asset.generator,/C\+\+26/);
  const joints=instrumentJoints(arena.scene);
  const names=new Set();
  asset.scene.traverse(node=>{if(node.isBone && node.name!=='Recital')names.add(node.name);});
  assert.deepEqual(names,joints);
  const parts=sculpture(asset.scene);
  for(const [name,stage] of sculpture(arena.scene)) compareFinish(stage,parts.get(name),joints);
  const solo=arena.animations.find(clip=>clip.name==='Solo');
  const [clip]=asset.animations;
  assert.equal(clip.name,'Solo');
  assert.equal(clip.duration,solo.duration);
  const tracks=solo.tracks.filter(track=>joints.has(track.name.split('.')[0]));
  assert.equal(clip.tracks.length,tracks.length);
  for (const track of tracks) {
    const target=clip.tracks.find(t=>t.name===track.name);
    assert.deepEqual(target.times,track.times,track.name);
    assert.deepEqual(target.values,track.values,track.name);
  }

  // Pausing, replaying and showing the miniature cannot advance another rig.
  const film=recital(id,asset),other=recital(id,asset);
  const bounds=rig=>{
    rig.updateMatrixWorld(true); // Refresh the skinned mesh's inverse bind matrix as in render().
    return new Box3().setFromObject(rig,true);
  };
  const transforms=rig=>Array.from(joints,name=>{
    const node=rig.model.getObjectByName(name);
    node.updateMatrix();
    return node.matrix.toArray();
  });
  const initial=transforms(other);
  film.pose(1.18);
  const pose=transforms(film);
  film.pose(4);
  assert.notDeepEqual(transforms(film),pose);
  film.pose(1.18);
  assert.deepEqual(transforms(film),pose);
  assert.deepEqual(transforms(other),initial);
  const orbit=miniature(id,asset);
  assert.equal(orbit.children.length,2);
  const triangles=geos=>[...geos].reduce((count,m)=>count+m.geometry.index.count/3,0);
  assert.equal(triangles(orbit.children),triangles(parts.values()));
  const extent=bounds(orbit).getSize(new Vector3());
  assert.ok(Math.max(extent.x,extent.y)>1 && Math.max(extent.x,extent.y,extent.z)<2);
  assert.deepEqual(transforms(other),initial);

  // Use the actual skinned vertices. The bind-pose bounds miss the longest
  // pipes and the moving speakers. Ignore the soft glow around each light.
  const table=new Reliquary(null);
  film.light=()=>{};
  Object.assign(table,{id,item:film,camera:new OrthographicCamera(),aura:new PointLight()});
  for(const [width,height] of [[1220,720],[350,540]]) {
    const halfHeight=table.camera.top=table.span(width,height);
    const halfWidth=halfHeight*width/height;
    for(let k=0;k<32;k++) {
      table.present(1.5+k*.17,k*Math.PI/16);
      const {min,max}=bounds(film.root);
      assert.ok(min.x>-halfWidth && max.x<halfWidth,'clipped horizontally at turn '+k);
      assert.ok(min.y>-halfHeight && max.y<halfHeight,'clipped vertically at turn '+k);
      assert.ok(min.z>-5 && max.z<7,'outside camera depth at turn '+k);
    }
  }
});
