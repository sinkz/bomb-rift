import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeParts } from '../arena-actors.js';
import { Turntable } from '../turntable.js';
import { loadInstrument, recital } from './instruments.js';
import { recitalLight } from './recital-fx.js';
import { FILM_BEAT } from './score.js';

const black=0x141123, dark=0x401d23, wood=0x933d20, oak=0xcc6d2f, brass=0xe99125;
const gold=0xffcf69, bone=0xfff2ca, teal=0x22ecda;
const tau=Math.PI*2;
const varnish=new T.MeshStandardMaterial({ vertexColors:true, roughness:.31, metalness:.27, flatShading:true });
const palette=new Map();
function paint(color) {
  if (!palette.has(color)) {
    const lit=color===teal;
    palette.set(color,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:lit?.97:0}));
  }
  return palette.get(color);
}
// Build one or two draw calls per moving part. All quantities are local to the
// joint, so the winding handle, spindle and lid rotate around real pivots.
function joint(draw) {
  const group=new T.Group();
  const put=(geo,color,x,y,z,rx=0,ry=0,rz=0) => {
    const part=new T.Mesh(geo,paint(color));
    part.position.set(x,y,z);
    part.rotation.set(rx,ry,rz);
    group.add(part);
    return part;
  };
  const cube=(color,x,y,z,w,h,d,rz=0,r=.02) =>
    put(r>0 ? new RoundedBoxGeometry(w,h,d,1,Math.min(w/3,h/3,d/3,r)) : new T.BoxGeometry(w,h,d),color,x,y,z,0,0,rz);
  const cylinder=(color,x,y,z,r,h,angle=0,rx=0,r2=r,n=24) =>
    put(new T.CylinderGeometry(r,r2,h,n),color,x,y,z,rx,0,angle);
  const ball=(color,x,y,z,r,sy=1,sx=1) => {
    const part=put(new T.SphereGeometry(r,14,9),color,x,y,z);
    part.scale.set(sx,sy,1);
    return part;
  };
  const ring=(color,x,y,z,r,width,rx=0,ry=0) =>
    put(new T.TorusGeometry(r,width,7,32),color,x,y,z,rx,ry);
  draw({cube,cylinder,ring,ball});
  return mergeParts(group,varnish);
}

export function musicBox() {
  const root=new T.Group();
  const base=joint(({cube,cylinder,ball,ring})=>{
    cube(dark,0,-.32,0,2.48,.65,1.55,0,.11);
    cube(wood,0,-.293,0,2.51,.504,1.58,0,.087);
    cube(black,0,.012,0,2.3,.021,1.38);
    for(const y of [-.58,-.05])cube(brass,0,y,0,2.56,.093,1.65,0,.046);
    for(const side of [-1,1]){
      for(const z of [-.766,.766]) {
        ball(brass,side*1.133,-.637,z*.863,.129,.61);
        cube(brass,side*1.115,-.333,z,.237,.52,.119);
        for(const y of [-.471,-.171])ball(gold,side*1.115,y,z*1.087,.034);
      }
      cylinder(brass,side*.88,.072,.063,.25,.113,Math.PI/2);
      cube(gold,side*.87,.008,.083,.096,.131,.735);
      cube(oak,side*.592,-.293,.795,.657,.027,.026);
      cube(oak,side*.592,-.407,.795,.657,.027,.026);
    }
    for(let i=0;i<15;i++){
      const tine=cube(i%3===1?gold:bone,(i-7)*.107,.107,.453,.072,.033,.431-.017*(i%4),0,.008);
      tine.rotation.x=.106;
    }
    cube(brass,0,.089,.649,1.931,.115,.134);
    cube(brass,0,-.28,.828,.34,.34,.08,Math.PI/4);
    ring(dark,0,-.28,.875,.112,.03);
    ball(teal,0,-.28,.88,.098);
  });
  const spindle=joint(({cylinder,ball})=>{
    cylinder(oak,0,0,0,.205,1.739,Math.PI/2);
    for(let i=0;i<16;i++) {
      cylinder(brass,(i-7.5)*.107,0,0,.213,.099,Math.PI/2);
      for(let j=0;j<3;j++){
        const a=tau*((i*13+j*5)%21)/21;
        ball(gold,(i-7.5)*.107,.22*Math.cos(a),.22*Math.sin(a),.033);
      }
    }
  });
  spindle.position.set(0,.122,.035);
  const lid=joint(({cube,ball,ring})=>{
    cube(dark,0,0,-.772,2.54,.228,1.558,0,.094);
    cube(wood,0,-.103,-.772,2.477,.05,1.477);
    cube(0x123549,0,-.137,-.772,2.121,.03,1.18);
    for (const side of [-1,1]){
      cube(brass,side*1.079,-.145,-.772,.066,.051,1.26);
      cube(gold,side*1.203,-.027,-.772,.09,.279,1.514);
      for (const z of [-.156,-1.38])ball(gold,side*.922,-.162,z,.044);
    }
    for(const z of [-.161,-1.378]) cube(brass,0,-.141,z,2.21,.053,.053);
    for (const r of [.469,.524])ring(brass,0,-.176,-.78,r,.016,Math.PI/2);
    for (let i=0;i<12;i++) ball(i%2?gold:teal,.72*Math.cos(i*tau/12),-.18,-.78+.47*Math.sin(i*tau/12),.024);
  });
  const flower=joint(({ball})=>{
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      const petal=ball(teal,.222*Math.sin(a),-.012,.222*Math.cos(a),.129, .46);
      petal.scale.z=1.55;
      petal.rotation.y=a;
    }
    ball(gold,0,-.066,0,.128);
  });
  const key=joint(({cylinder,ring})=>{
    cylinder(brass,.18,0,0,.052,.51,Math.PI/2);
    for(const y of [-.125,.125]) ring(gold,.414,y,0,.137,.042);
  });
  // The inner face points down when the lid is closed and toward the camera
  // when it opens, with the hinge on the rear edge of the case.
  flower.position.set(0,-.195,-.78);
  lid.add(flower); lid.position.set(0,.156,-.765);
  key.position.set(1.237,-.291,0);
  root.add(base,spindle,lid,key);
  return {root,base,spindle,lid,key,flower};
}

export class Reliquary extends Turntable {
  createModel() {
    super.createModel();
    this.camera.position.set(0,2.1,6);
    this.rim.color.set(0x6cd5ff);
    this.key.intensity=3.1;
    this.aura=new T.PointLight(teal,1,3,1.65);
    this.aura.position.set(0,.68,.48);
    this.scene.add(this.aura);
    this.box=musicBox();
    this.box.lid.scale.z=-1;
    this.items={box:this.box};
  }
  show(host,id,reduced,quality) {
    this.attach(host,host,reduced,quality);
    if (!this.render) return;
    if (this.item) this.scene.remove(this.item.root);
    this.id=id;
    this.item=null;
    host.classList.remove('no-webgl');
    this.pending=!this.items[id];
    host.classList.toggle('waiting',this.pending);
    if (!this.pending) return this.put(this.items[id]);
    loadInstrument(id).then(asset=>{
      // Skipping a cue or changing languages can replace the host mid-load.
      if (this.id!==id || this.host!==host || !host.isConnected) return;
      if (asset) this.put(this.items[id] ||= recital(id,asset));
      else host.classList.add('no-webgl');
      this.pending=false;
      host.classList.remove('waiting');
    });
  }
  put(item) {
    this.item=item;
    this.scene.add(item.root);
    const view=item.view;
    if (view) {
      item.light ||= recitalLight(this.id,item.model);
      this.camera.position.set(0,0,7);
      this.camera.lookAt(0,0,0);
      this.rim.color.set(view.rim);
      this.key.intensity=3.36;
      this.aura.color.set(view.rim);
      this.aura.position.set(.15,.38,.98);
    } else {
      this.camera.position.set(0,2.1,6);
      this.camera.lookAt(0,.446,0);
      this.rim.color.set(0x6cd5ff);
      this.key.intensity=3.1;
      this.aura.color.set(teal);
      this.aura.position.set(0,.68,.48);
    }
    this.angle=this.goal=this.front=view?.yaw??-.34;
    this.dirty=true;
  }
  span(w,h) {
    const view=this.item.view;
    return view ? Math.max(view.height,view.width*h/w)/2 : 1.69*Math.max(1,1.132*h/w);
  }
  present(beat,yaw,intro=1) {
    const {root,view}=this.item;
    this.item.pose(beat);
    this.item.light(beat);
    root.rotation.set(view.pitch,yaw,0);
    root.position.y=this.soft?0:.012*view.height*Math.sin(beat*Math.PI);
    // Project the depth and width of the two broad rigs onto the tilted
    // view. Preserve the front close-up as the player spins the turntable.
    const side=Math.abs(Math.sin(yaw)),front=Math.abs(Math.cos(yaw));
    const extent=this.id==='disc' ? .28+1.52*side+.61*front :
      this.id==='organ' ? 1.73+1.02*side+.8*front : 0;
    const fit=extent>0?Math.min(1,this.camera.top/extent):1;
    root.scale.setScalar(fit*(1-.23*(1-intro)));
    this.aura.intensity=.39+.64*Math.exp(-4*(beat%1));
    this.aura.position.x=Math.sin(beat)*.77;
  }
  draw(t,dt,fx) {
    if (!this.item || !this.begin(dt)) return;
    const time=this.soft ? 2.38 : t;
    const intro=T.MathUtils.smoothstep(time,0,.9);
    const {root,view}=this.item;
    if (view) {
      const beat=time/FILM_BEAT;
      const yaw=this.angle+(this.soft?0:.23*Math.sin(time*1.39)-.54*(1-intro));
      this.present(beat,yaw,intro);
    } else {
      const breaking=fx==='break' ? T.MathUtils.smoothstep(time,.9,2.32) : 0;
      const pulse=Math.exp(-4*Math.abs(time-.33)) + Math.exp(-5*Math.abs(time-.67));
      root.rotation.y=this.angle+(this.soft?0:.23*Math.sin(time*.85)-(1-intro)*.71);
      root.position.y=this.soft?0:Math.sin(time*1.9)*.045;
      root.scale.setScalar(1-(1-intro)*.32);
      this.aura.intensity=(.17+.10*Math.cos(time*4)+pulse*.42)*(1-breaking);
      const {lid,key,spindle,flower}=this.box;
      lid.rotation.x=-.49-1.43*T.MathUtils.smoothstep(time,.17,1.55)-breaking*.58;
      lid.position.y=.156+breaking*1.85;
      key.rotation.x=time*2.85*(fx==='rewind'?-1:1);
      key.position.x=1.237+2.78*breaking;
      spindle.rotation.x=time*1.96;
      spindle.position.x=-2.32*breaking;
      spindle.position.y=.122+.39*breaking;
      spindle.rotation.z=-breaking*1.7;
      flower.rotation.y=.22*time;
      flower.scale.setScalar((.85+.093*pulse)*(1-.8*breaking));
    }
    this.render.render(this.scene,this.camera);
  }
}
