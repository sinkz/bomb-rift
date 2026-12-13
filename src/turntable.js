import * as THREE from 'three';

// The camp, fitting room and bestiary use this canvas. The cached WebGL
// context follows the visible model while lights and cameras stay independent.
const renderers = new WeakMap();

function canvasFor(arena) {
  if (!renderers.has(arena)) {
    const render=new THREE.WebGLRenderer({alpha:true,antialias:true});
    render.outputColorSpace=THREE.SRGBColorSpace;
    render.toneMapping=THREE.ACESFilmicToneMapping;
    render.toneMappingExposure=1.03;
    render.domElement.setAttribute('aria-hidden','true');
    renderers.set(arena,render);
  }
  return renderers.get(arena);
}

export class Turntable {
  constructor(arena,front=-.42) {
    this.arena=arena;
    this.front=this.angle=this.goal=front;
    this.time=0;
  }
  createModel() {
    const scene=this.scene=new THREE.Scene();
    const camera=this.camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,12);
    camera.position.set(0,2.05,5);
    camera.lookAt(0,.858,0);
    const key=this.key=new THREE.DirectionalLight(0xfff1d8,2.53);
    key.position.set(-3,4,4);
    const rim=this.rim=new THREE.DirectionalLight(0xb5fdff,4.5);
    rim.position.set(2.5,1.3,-2.5);
    const fill=new THREE.DirectionalLight(0xcbdafa,.93);
    fill.position.set(3,.6,3);
    scene.add(key,rim,fill,new THREE.HemisphereLight(0xf0faff,0x9165a9,1.12));
    this.render=canvasFor(this.arena);
  }
  attach(root,host,soft,highQuality) {
    this.root=root;
    this.host=host;
    this.soft=soft;
    this.size=0;
    this.density=Math.min(highQuality?2:1.15,Math.max(highQuality?1.5:1,devicePixelRatio));
    this.angle=this.goal=this.front;
    this.pointer=null;
    if (!this.render && !this.failed && this.arena) {
      try { this.createModel(); } catch { this.failed=true; }
    }
    if (this.render) this.host.append(this.render.domElement);
    else root.classList.add('no-webgl');
    this.host.onpointerdown=e=>{
      if (!e.isPrimary) return;
      this.host.setPointerCapture(e.pointerId);
      this.pointer=e.pointerId;
      this.last=e.clientX;
      this.goal=this.angle;
    };
    this.host.onpointermove=e=>{
      if (e.pointerId!==this.pointer) return;
      this.angle=this.goal+=(e.clientX-this.last)*5.4/this.host.clientWidth;
      this.last=e.clientX;
      this.dirty=true;
    };
    this.host.onlostpointercapture=()=>{ this.pointer=null; };
    this.host.onkeydown=e=>{
      if (e.key!=='ArrowRight' && e.key!=='ArrowLeft') return;
      e.preventDefault();
      this.turn(e.key==='ArrowRight'?1:-1);
    };
  }
  turn(direction) {
    this.goal=direction?this.goal+direction*Math.PI/3:this.front;
    this.dirty=true;
  }
  begin(dt,force=false) {
    if (!this.host?.isConnected || !this.render || this.render.domElement.parentNode!==this.host || document.hidden) return;
    const w=this.host.clientWidth,h=this.host.clientHeight;
    if (!w || !h) return;
    const size=w*10000+h;
    if (size!==this.size) {
      this.size=size;
      this.render.setSize(Math.round(w*this.density),Math.round(h*this.density),false);
      const span=this.span(w,h);
      Object.assign(this.camera,{top:span,bottom:-span,left:-span*w/h,right:span*w/h});
      this.camera.updateProjectionMatrix();
      force=true;
    }
    if (this.soft && !force && !this.dirty) return;
    this.dirty=false;
    this.time+=dt;
    this.angle=this.soft?this.goal:THREE.MathUtils.damp(this.angle,this.goal,13,dt);
    return true;
  }
  span(w,h) { return Math.max(1.04,1.03*h/w); }
}
