import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BossLibrary } from '../../src/boss-models.js';
import { fitGuardian } from '../../src/encounter-art.js';
import { soloPose, barTime } from '../../src/solo-score.js';
import { recitalBounds } from '../../src/stage-rig.js';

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
  const labels=[['Sino 1','Sino 2'],['Palheta','Trastes'],['Mão 1','Mão 2'],
    ['Tambor 1','Tambor 2'],['Disco 1','Disco 2'],['Teclado 1','Teclado 2']];
  const inspect=document.querySelector('#inspect-hands'),pick=document.querySelector('.hand-pick');
  const centre=new THREE.Vector3(),anchor=new THREE.Vector3(),other=new THREE.Vector3();
  let focus=-1,magnify=0,pan=0;
  let target=front,angle=front,tilt=.01,goal=.01,drag=null;
  let actor,world,choice,request=0,inView=false,changed=true,previous=-1,stamp=0;
  const draw=now=>{
    request=0;
    if (!actor || !inView || document.hidden || !screen.active()) return;
    const running=!audio.paused && !audio.ended;
    const detail=focus<0?0:1;
    const moving=Math.abs(angle-target)>.001 || Math.abs(tilt-goal)>.001 ||
      Math.abs(detail-magnify)>.001 || (detail && Math.abs(focus-pan)>.001);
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
    actor.update(screen.soft()?0:dt,{solo:pose,reducedMotion:screen.soft()});
    group.rotation.y=angle;
    magnify=screen.soft()?detail:THREE.MathUtils.damp(magnify,detail,15,dt);
    if (detail) pan=screen.soft()?focus:THREE.MathUtils.damp(pan,focus,19,dt);
    const {depth,radius}=recitalBounds[actor.key];
    const unit=group.scale.x*actor.root.scale.x*actor.model.scale.x;
    const aspect=host.clientHeight/host.clientWidth;
    const whole=Math.max(1.188+.91*Math.max(0,tilt-.01),(unit*radius+.055)*aspect);
    const close=Math.max(1.188,1.31*aspect)*(choice===2?.254:.316);
    const level=choice===4?.79:choice===2?.889:.83;
    const span=THREE.MathUtils.lerp(whole,close,magnify);
    centre.set(Math.sin(angle)*unit*depth,level,0);
    if (magnify>.001) {
      // Track the actual animated palms so rotation and scrubbing keep
      // the selected contact in frame, even behind the instrument.
      const [a,b]=actor.instrument.arms;
      a.hand.localToWorld(anchor.copy(a.hand.geometry.boundingSphere.center));
      b.hand.localToWorld(other.copy(b.hand.geometry.boundingSphere.center));
      centre.lerp(anchor.lerp(other,pan),magnify);
    }
    camera.position.set(centre.x,centre.y+1.19+tilt*4.5,centre.z+5);
    camera.lookAt(centre);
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
  const focusOn=which=>{
    const detail=which>=0;
    if (detail && focus<0) pan=which;
    focus=which;
    host.classList.toggle('detail',detail);
    inspect.querySelector('span').textContent=detail?'Inteiro':'Ver mãos';
    inspect.setAttribute('aria-expanded',String(detail));
    pick.hidden=!detail;
    [...pick.children].forEach((button,i)=>{
      button.textContent=labels[choice][i];
      button.setAttribute('aria-pressed',String(i===which));
    });
    goal=detail?[.079,.075,.032,.396,.4,.334][choice]:.01;
    const view=detail?(which?-.24:choice===1?-.61:.24):front;
    target=angle+Math.atan2(Math.sin(view-angle),Math.cos(view-angle));
    redraw();
  };
  const reset=()=>focusOn(-1);
  inspect.onclick=()=>focusOn(focus<0?0:-1);
  for (const button of pick.children) button.onclick=()=>focusOn(Number(button.dataset.hand));
  const turn=direction=>{if(!direction)reset();else{target+=direction*Math.PI/4;redraw();}};
  canvas.addEventListener('keydown',e=>{
    if(e.key==='1' || e.key==='2') {focusOn(Number(e.key)-1);return;}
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
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();reset();host.classList.remove('rendered');});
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
    magnify=pan=0;
    reset();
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
