import * as T from 'three';
import { studio, fitFigure } from '../showroom.js';

const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const press=(button,on)=>button.setAttribute('aria-pressed',String(on));
const by=id=>document.getElementById(id);

export function makeStage(canvas) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.085;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const pane=studio();
  const {scene,camera,dust,plate}=pane;
  const spin=by('spin'),arena=by('camera');
  const base={yaw:-.41,pitch:.187,zoom:1,dx:0,dy:0,hand:-1};
  const view={...base};
  let actor,dirty=true,auto=false,top=false,elapsed=0;
  const observer=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    const px=Math.min(2,window.devicePixelRatio,Math.sqrt(4100000/(w*h)));
    renderer.setPixelRatio(px);
    renderer.setSize(w,h,false);
    dust.material.uniforms.px.value=px;
    pane.viewport={w,h,marginTop:h*.059,marginBottom:h*.113};
    dirty=true;
  });
  observer.observe(canvas);
  function rotate(on) {
    auto=on;
    press(spin,on);
  }
  function setView(on) {
    top=on;
    press(arena,on);
    if (on) {
      rotate(false);
      view.yaw=Math.atan2(10,15);
      view.pitch=Math.atan2(19,Math.hypot(10,15));
    }
    dirty=true;
  }
  function reset() {
    rotate(false);
    setView(false);
    Object.assign(view,base);
  }
  reset();
  const zoom=k=>{
    view.zoom=clamp(view.zoom*k,.55,2.85);
    dirty=true;
  };
  by('reset').onclick=reset;
  by('grow').onclick=()=>zoom(1.15);
  by('shrink').onclick=()=>zoom(1/1.15);
  spin.onclick=()=>{rotate(!auto);setView(false);};
  arena.onclick=()=>top?reset():setView(true);
  const drag=(dx,dy)=>{
    rotate(false);setView(false);
    view.yaw-=dx;
    view.pitch=clamp(view.pitch+dy,-1.44,Math.PI/2-.003);
  };
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    zoom(Math.exp(-clamp(event.deltaY,-150,150)*.00132));
  },{passive:false});
  const touches=new Map();
  const distance=()=>{
    const [a,b]=touches.values();
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  canvas.onpointermove=e=>{
    const touch=touches.get(e.pointerId);
    if (!touch) return;
    const x=e.clientX,y=e.clientY;
    const pinch=touches.size===2 && distance();
    if (!pinch) drag((x-touch.x)*.011,(y-touch.y)*.008);
    touches.set(e.pointerId,{x,y});
    if (pinch) zoom(distance()/pinch);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>touches.delete(e.pointerId);
  canvas.onkeydown=e=>{
    const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
    const dy=Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown');
    if (dx||dy) {
      e.preventDefault();
      e.stopPropagation();
      drag(dx*.16,dy*.113);
    }
  };
  return {
    mount(item,next) {
      actor?.root.removeFromParent();
      actor=next;
      scene.add(actor.root);
      plate.material.uniforms.ink.value.set(item.color);
      dust.material.uniforms.ink.value.set(item.color);
      canvas.setAttribute('aria-label',item.name+' em 3D. Arraste ou use as setas para girar.');
      dirty=true;
    },
    redraw(){dirty=true;},
    paint(dt,clip,phase,running) {
      if (!actor||!pane.viewport||(!dirty&&!auto&&!running)) return;
      if (auto) view.yaw+=dt*.689;
      if (running) elapsed+=dt;
      actor.sample(clip,phase);
      actor.root.updateMatrixWorld(true);
      const {hit,beat}=plate.material.uniforms;
      beat.value=clip==='Solo'?phase*16:elapsed*.77;
      const crest=clip==='Echo'||clip==='Leap'?.55:clip==='Strike'?.625:1;
      hit.value=clip==='Solo'?Math.pow(1-beat.value%1,3):
        phase>=crest?Math.exp(-22*(phase-crest)):0;
      dust.material.uniforms.phase.value=elapsed/12;
      fitFigure(actor,pane,view,actor.frames[clip],0);
      renderer.render(scene,camera);
      dirty=false;
    }
  };
}
