import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BossLibrary } from '../../src/boss-models.js';
import { fitGuardian } from '../../src/encounter-art.js';
import { soloPose, barTime } from '../../src/solo-score.js';

async function inflate(data) {
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

// Use the game's own mechanical rigs, glTF clips, ink contours and lighting
// model. No game state or external request is needed for this stage.
export function makeStage(host,worlds,audio,screen) {
  const canvas=host.querySelector('canvas');
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,canvas});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.07;
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,16);
  const rim=new THREE.DirectionalLight(0xff8040,4.5);
  rim.position.set(2.5,1.3,-2.5);
  const key=new THREE.DirectionalLight(0xfff1da,2.43);
  key.position.set(-3,4,4);
  const fill=new THREE.DirectionalLight(0xcbe7ff,.86);
  fill.position.set(3,.6,3);
  const kick=new THREE.PointLight(0xff9044,0,6,2);
  kick.position.set(-.65,1.2,1.36);
  scene.add(key,fill,rim,kick,new THREE.HemisphereLight(0xf0faff,0x9165a9,1.11));
  const group=new THREE.Group();
  scene.add(group);
  const models=new Map(),requests=new Map(),library=new BossLibrary(models);
  const offstage=new THREE.Vector3(80,0,80);
  const front=.18;
  const scale=[1.84,1.81,1.96,1.79,1.68,1.81];
  let target=front,angle=front,tilt=.01,goal=.01,drag=null;
  let actor,world,choice,request=0,inView=false,changed=true,previous=-1,stamp=0;
  const draw=now=>{
    request=0;
    if (!actor || !inView || document.hidden || !screen.active()) return;
    const running=!audio.paused && !audio.ended;
    const moving=Math.abs(angle-target)>.001 || Math.abs(tilt-goal)>.001;
    if (running || moving || changed) schedule();
    const dt=previous===-1?0:Math.min(.057,(now-previous)/1000);
    if (!changed && !moving && running && dt<.016) return;
    previous=now;
    angle=screen.soft()?target:THREE.MathUtils.damp(angle,target,18,dt);
    tilt=screen.soft()?goal:THREE.MathUtils.damp(tilt,goal,14,dt);
    const base=.73;
    const playhead=audio.ended || (audio.paused && !audio.currentTime)?base:audio.currentTime;
    const moment=Math.min(barTime(world.id)*4-.001,playhead);
    const pose=soloPose(world.id,moment);
    // The promotion pose starts with the whole instrument visible. In
    // combat it assembles during the first quarter second.
    pose.time=Math.max(.3,moment);
    actor.update(screen.soft()?0:dt,{solo:pose,reducedMotion:screen.soft()});
    group.rotation.y=angle;
    const span=Math.max(1.188,1.31*host.clientHeight/host.clientWidth);
    const level=choice===4?.79:choice===2?.889:.83;
    camera.position.set(0,level+1.19+tilt*4.5,5);
    camera.lookAt(0,level,0);
    Object.assign(camera,{top:span,bottom:-span,left:-span*host.clientWidth/host.clientHeight,right:span*host.clientWidth/host.clientHeight});
    camera.updateProjectionMatrix();
    kick.intensity=screen.soft() || !running?0:.61*pose.pulse+.25*pose.attack;
    renderer.render(scene,camera);
    host.classList.add('rendered');
    changed=false;
  };
  function schedule(){ if(!request) request=requestAnimationFrame(draw); }
  const redraw=()=>{changed=true;schedule();};
  const resize=()=>{
    const w=host.clientWidth,h=host.clientHeight;
    if (!w || !h) return;
    const ratio=Math.min(2,Math.max(1.33,devicePixelRatio),1490/w);
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
    redraw();
  };
  const observer=new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if (inView) redraw();
  });
  observer.observe(host);
  new ResizeObserver(resize).observe(host);
  for(const event of ['play','playing','ended','pause','seeked'])audio.addEventListener(event,redraw);
  document.addEventListener('visibilitychange',redraw);
  const reset=()=>{target=angle+Math.atan2(Math.sin(front-angle),Math.cos(front-angle));goal=.01;redraw();};
  const turn=direction=>{if(!direction)reset();else{target+=direction*Math.PI/4;redraw();}};
  canvas.addEventListener('keydown',e=>{
    if (!['ArrowLeft','ArrowRight','Home'].includes(e.key)) return;
    e.preventDefault();
    turn(e.key==='Home'?0:e.key==='ArrowLeft'?-1:1);
  });
  canvas.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:angle,tilt};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag || e.pointerId!==drag.id)return;
    target=angle=drag.yaw+(e.clientX-drag.x)*5.5/host.clientWidth;
    goal=tilt=THREE.MathUtils.clamp(drag.tilt+(e.clientY-drag.y)*1.45/host.clientHeight,-.31,.4);
    redraw();
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  canvas.addEventListener('dblclick',reset);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.classList.remove('rendered');});
  canvas.addEventListener('webglcontextrestored',redraw);
  async function show(index) {
    const id=++stamp;
    if (actor) { group.remove(actor.root);actor.dispose();actor=null; }
    choice=index;
    world=worlds[choice];
    host.classList.remove('rendered');
    const {key,model}=world;
    angle=target=front;
    tilt=goal=.01;
    if(!requests.has(key)) {
      requests.set(key,inflate(model).then(data=>new GLTFLoader().parseAsync(data,'')).then(gltf=>models.set(key,gltf)));
    }
    await requests.get(key);
    if (id!==stamp) return;
    actor=library.create(key);
    fitGuardian(actor,offstage,true);
    group.scale.setScalar(scale[index]/actor.root.userData.labelHeight);
    rim.color.set(world.theme);
    kick.color.set(world.color);
    group.add(actor.root);
    resize();
    redraw();
  }
  return {turn,redraw,show};
}
