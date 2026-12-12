// Render the exact shipped GLB in a concert pose against alpha.
// The review page uses these stills as covers. The film itself shows the HUD.
import * as THREE from 'three';
import { bossSources } from '../../src/boss-sources.js';
import { loadBossLibrary, bossKeyFor } from '../../src/boss-models.js';
import { fitGuardian } from '../../src/encounter-art.js';
import { SOLOS, soloPose } from '../../src/solo-score.js';

const direction={
  // Head turn, tilt, time on the solo clock, view from above.
  ruins:  [-.28,-.11,1.03,.087],
  forge:  [-.33,-.14,.86,.11],
  abyss:  [-.20,-.086,1.45,.055],
  garden: [-.14,.06,1.72,.19],
  storm:  [-.27,.04,.92,.25],
  frost:  [-.32,-.05,1.28,.155],
};

export async function shoot(world, overrides=null,size=896) {
  const lib=await loadBossLibrary(bossSources,[bossKeyFor(world)]);
  const scene=new THREE.Scene(), camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,55);
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(2*size,2*size);
  renderer.setClearColor(0,0);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.1;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight(0xf5fbff,0x9980f1,1.37));
  const light=(x,y,z,color,power)=>{
    const lamp=new THREE.DirectionalLight(color,power);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  };
  light(-4,5,4,0xffeedc,2.2);
  light(-6,3,-5,0x8cc9ff,4.2);
  light(4,3,-2,SOLOS[world].light,4.7);
  light(3,-1.7,4,SOLOS[world].color,.65);
  const figure=lib.create(world);
  try {
    fitGuardian(figure,new THREE.Vector3(90,90,90),true);
    const root=figure.root;
    const [yaw,roll,time,pitch]=overrides || direction[world];
    figure.update(0,{solo:soloPose(world,time)});
    const rig=new THREE.Group();
    rig.add(root);
    rig.rotation.set(pitch,yaw,roll,'ZXY');
    scene.add(rig);
    rig.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(rig,true);
    const dim=box.getSize(new THREE.Vector3()), center=box.getCenter(new THREE.Vector3());
    const r=Math.max(dim.x,dim.y)*.529;
    Object.assign(camera,{left:-r,right:r,bottom:-r,top:r});
    camera.position.copy(center);
    camera.position.z+=14;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const target=document.createElement('canvas');
    target.width=target.height=size;
    const ctx=target.getContext('2d');
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(renderer.domElement,0,0,size,size);
    if (renderer.getContext().getError()) throw new Error('WebGL capture failed');
    return target.toDataURL('image/webp',.962);
  } finally {
    figure.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
