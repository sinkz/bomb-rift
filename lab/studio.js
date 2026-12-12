import { studio, fitFigure } from './showroom.js';
import * as T from 'three';
import { cast, contactTime, duration } from './catalog.js';
import cpp from './frames/cpp.json';
import js from './frames/js.json';
import old from './frames/old.json';

const hulls={cpp,js,old};
const colors={cpp:0xffb456,js:0x32deff,old:0xbf98ff};
const {min,max}=Math;
export function createStudio(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x000000,0);
  renderer.autoClear=false;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.063;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const panes=[studio(),studio()];
  let width=0,height=0,ratio=1;
  function resize(boxes){
    width=canvas.clientWidth;height=canvas.clientHeight;
    ratio=min(window.devicePixelRatio||1,2,Math.sqrt(3800000/max(1,width*height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);
    const rect=canvas.getBoundingClientRect();
    for(let i=0;i<panes.length;i++){
      const b=boxes[i].getBoundingClientRect();
      const bar=boxes[i].querySelector('.actions').getBoundingClientRect();
      const bottomBar=bar.top>b.top+b.height*.5;
      const marginTop=max(.078*b.height,bottomBar?24:min(.32*b.height,bar.bottom-b.top+5));
      const marginBottom=max(.096*b.height,bottomBar?min(.32*b.height,b.bottom-bar.top+5):25);
      panes[i].viewport={x:b.left-rect.left,y:rect.bottom-b.bottom,w:b.width,h:b.height,marginTop,marginBottom};
    }
  }
  function render(actors,id,u,controls){
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    for(const [i,actor] of actors.entries()){
      const pane=panes[i],{scene,camera,plate,dust,viewport}=pane;
      const {x,y,w,h}=viewport;
      if(!actor||!w||!h)continue;
      if(pane.actor!==actor||actor.root.parent!==scene){
        if(pane.actor)scene.remove(pane.actor.root);
        scene.add(actor.root);
        pane.actor=actor;
        plate.material.uniforms.ink.value.setHex(colors[actor.kind]);
        dust.material.uniforms.ink.value.setHex(colors[actor.kind]);
        actor.root.traverse(o=>{if(o.isMesh)o.castShadow=true;});
      }
      actor.sample(id,u);
      actor.root.updateMatrixWorld(true);
      const {beat,hit}=plate.material.uniforms;
      beat.value=id==='Solo'?16*u:0;
      const after=id==='Strike'?u*duration(id,actor.index)-contactTime:0;
      hit.value=id==='Solo'?Math.pow(1-beat.value%1,3):
        id==='Strike' && after>=0 ? Math.exp(-10*after) : 0;
      dust.material.uniforms.phase.value=id==='Solo'?u:0;
      dust.material.uniforms.px.value=ratio;
      fitFigure(actor,pane,controls,hulls[actor.kind][cast[actor.index].key][id]);
      renderer.setViewport(x,y,w,h);
      renderer.setScissor(x,y,w,h);
      renderer.render(scene,camera);
    }
  }
  return {resize,render};
}
