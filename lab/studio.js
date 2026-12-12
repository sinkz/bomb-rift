import * as T from 'three';
import { cast, contactTime, duration } from './catalog.js';
import cpp from './frames/cpp.json';
import js from './frames/js.json';
import old from './frames/old.json';

const hulls={cpp,js,old};
const colors={cpp:0xffb456,js:0x32deff,old:0xbf98ff};
const {sin,cos,min,max}=Math;
const vertical=new T.Vector3();
const right=new T.Vector3();
const view=new T.Vector3();
const target=new T.Vector3();
const point=new T.Vector3();

// The turntable is drawn in world space. Its tick marks and the light moving
// around the rim stay aligned to the actor even in the orthographic side view.
function floor(){
  const geom=new T.PlaneGeometry(5,5).rotateX(-Math.PI/2);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{
      ink:{value:new T.Color()},beat:{value:0},hit:{value:0}
    },
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform vec3 ink;
      uniform float beat,hit;
      float line(float x,float r,float w){
        float aa=max(fwidth(x)*.72,.0003);
        return 1.-smoothstep(w-aa,w+aa,abs(x-r));
      }
      void main(){
        float d=length(p),a=atan(p.y,p.x), fade=1.-smoothstep(1.,1.94,d);
        float dial=fract(a*17.82535+.5);
        float cuts=1.-smoothstep(.21,.23,abs(dial-.5));
        float glow=exp(-19.*abs(d-.97));
        vec2 g=abs(fract(p*3.5)-.5)/max(fwidth(p*3.5),vec2(.0001));
        float grid=1.-smoothstep(.12,.92,min(g.x,g.y));
        float wave=fract(a*.47746-beat*.0625);
        float streak=smoothstep(.47,.99,wave);
        float rings=line(d,.975,.005)*(.65+.7*streak)+line(d,.867,.002)*.27
          +line(d,.992,.016)*cuts*.54+line(d,.758,.002)*.23;
        float bloom=.07*hit*exp(-8.*abs(d-.46-fract(beat)*.45));
        vec3 c=mix(vec3(.014,.018,.042),vec3(.029,.038,.08),smoothstep(.06,.86,d));
        c+=ink*(rings+glow*(.15+hit*.18)+bloom+grid*.038);
        c*=.22+.78*smoothstep(.03,.72,length(p*vec2(.86,1.27)));
        float alpha=fade*(.99-.47*smoothstep(1.,1.07,d));
        gl_FragColor=vec4(c,alpha);
        #include <colorspace_fragment>
      }`
  });
  const plate=new T.Mesh(geom,material);
  plate.renderOrder=-9;
  const shadow=new T.Mesh(geom,new T.ShadowMaterial({opacity:.51,depthWrite:false}));
  shadow.material.onBeforeCompile=shader=>{
    const varying='varying vec2 floorPosition;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloorPosition=position.xz;');
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <tonemapping_fragment>',
      'gl_FragColor.a*=1.-smoothstep(.61,1.05,length(floorPosition));\n#include <tonemapping_fragment>');
  };
  shadow.renderOrder=-7;
  shadow.position.y=.002;
  shadow.receiveShadow=true;
  plate.add(shadow);
  return plate;
}

function sparks(){
  // Stable seed across both panes. No random movement during timeline scrubs.
  let seed=4147;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const points=new Float32Array(112*3);
  for(let i=0;i<points.length;i++)points[i]=rng();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(points,3));
  const dots=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{phase:{value:0},ink:{value:new T.Color()},px:{value:1}},
    transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float phase,px;
      varying float light;
      void main(){
        float a=phase*6.2831853;
        float y=fract(position.y+phase*(1.+floor(position.z*2.)));
        float x=position.x+.009*sin(a+position.y*31.);
        gl_Position=vec4(vec2(x,y)*2.-1.,.995,1.);
        light=sin(y*3.141593)*(.33+.25*sin(a*3.+position.z*53.));
        gl_PointSize=(1.1+position.z*2.)*px;
      }`,
    fragmentShader:`
      uniform vec3 ink;
      varying float light;
      void main(){
        vec2 d=abs(gl_PointCoord-.5);
        float alpha=1.-smoothstep(.08,.53,d.x+d.y);
        gl_FragColor=vec4(ink,alpha*light);
        #include <colorspace_fragment>
      }`
  }));
  dots.frustumCulled=false;
  dots.renderOrder=-20;
  return dots;
}
function studio(){
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,48);
  const light=(color,intensity,x,y,z)=>{
    const l=new T.DirectionalLight(color,intensity);
    l.position.set(x,y,z);
    scene.add(l);return l;
  };
  scene.add(new T.HemisphereLight(0xe9f3ff,0xaa88a7,1.71));
  const key=light(0xffedd6,2.4,-3.8,7.6,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-4.4,right:4.4,top:5,bottom:-3,near:.1,far:17});
  key.shadow.normalBias=.016;
  key.shadow.bias=-.00025;
  key.shadow.radius=3;
  key.shadow.camera.updateProjectionMatrix();
  light(0x81cfff,4.3,2.6,2.2,-2.3);
  light(0xbcd2ff,1.17,2.9,.5,4);
  light(0xff9859,1.82,-3,1.2,-2);
  const plate=floor(),dust=sparks();
  scene.add(plate,dust);
  return {scene,camera,plate,dust};
}
function frame(actor,info,id,controls){
  const {camera,plate}=info;
  const {w,h,marginTop,marginBottom}=info.viewport;
  const aspect=w/h;
  const {yaw,pitch,zoom,dx,dy,hand}=controls;
  right.set(cos(yaw),0,-sin(yaw));
  view.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
  vertical.crossVectors(view,right);
  let xmin=Infinity,ymin=Infinity,xmax=-Infinity,ymax=-Infinity,wide=0,high=0;
  const pts=hulls[actor.kind][cast[actor.index].key][id];
  for(let k=0;k<pts.length;k+=3){
    point.fromArray(pts,k).multiplyScalar(.001);
    const x=right.dot(point),y=vertical.dot(point);
    xmin=min(xmin,x);xmax=max(xmax,x);ymin=min(ymin,y);ymax=max(ymax,y);
    wide=max(wide,Math.abs(point.x),Math.abs(point.z));
    high=max(high,point.y);
  }
  const spanY=ymax-ymin,spanX=xmax-xmin;
  const fit=min(1,aspect/1.25);
  let half=max(spanY*.5*h/(h-marginTop-marginBottom),spanX/(aspect*(h<372?1.47:1.6)));
  target.copy(right).multiplyScalar((xmin+xmax)/2)
    .addScaledVector(vertical,(ymin+ymax)/2+(marginTop-marginBottom)*half/h);
  if(hand>=0&&actor.hands[hand]){
    actor.hands[hand].getWorldPosition(target);
    half=max(.201*high,.176*wide)/max(.68,fit);
  }
  half/=zoom;
  target.addScaledVector(right,dx*half*2*aspect).addScaledVector(vertical,dy*half*2);
  camera.position.copy(target).addScaledVector(view,20);
  camera.up.copy(vertical);
  camera.lookAt(target);
  camera.left=-(camera.right=half*aspect);
  camera.bottom=-(camera.top=half);
  camera.updateProjectionMatrix();
  plate.scale.setScalar(max(high*.526,wide*.95,1.6));
  plate.visible=pitch>.004&&hand<0;
}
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
      frame(actor,pane,id,controls);
      renderer.setViewport(x,y,w,h);
      renderer.setScissor(x,y,w,h);
      renderer.render(scene,camera);
    }
  }
  return {resize,render};
}
