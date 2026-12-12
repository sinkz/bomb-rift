import * as T from 'three';
import { studio } from '../showroom.js';
import { load } from './figures.js';
import { portraits } from './catalog.js';

// Render the actual helmets and faces in the mode shown by the carousel.
// The launch screen never has to decode 21 GLBs just to make thumbnails.
export async function render() {
  const n=174, flat=document.createElement('canvas');
  flat.width=n*7; flat.height=n*4;
  const ctx=flat.getContext('2d');
  ctx.imageSmoothingQuality='high';
  const {camera,scene,dust,plate}=studio();
  plate.visible=dust.visible=false;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(480,480);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  for (const [i,item] of portraits.entries()) {
    const actor=await load(item);
    const hero=item.kind==='hero', small=item.kind==='horde';
    const clip='Idle', pivot=new T.Group();
    actor.dress?.(item.crest.id);
    actor.sample(clip,.122);
    scene.add(pivot);
    pivot.add(actor.root);
    pivot.rotation.set(small?.227:.119,.454,0,'XYZ');
    pivot.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(pivot,true);
    const size=box.getSize(new T.Vector3()), center=box.getCenter(new T.Vector3());
    const r=hero?size.y*.468:small?Math.max(size.x,size.y)*.535:Math.max(size.y*.409,size.x*.331);
    center.y=box.max.y-r*(item.id==='nivor'?1.224:.986);
    if (hero) center.x=actor.root.getObjectByName('Helmet').getWorldPosition(new T.Vector3()).x;
    if (item.id==='fulgra') center.y-=.081*size.y;
    camera.position.copy(center);
    camera.position.z+=12;
    Object.assign(camera,{top:r,left:-r,bottom:-r,right:r});
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    ctx.drawImage(renderer.domElement,(i%7)*n,Math.floor(i/7)*n,n,n);
    pivot.removeFromParent();
  }
  renderer.dispose();
  return flat.toDataURL('image/webp',.964);
}
