import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeParts } from '../arena-actors.js';
import { Turntable } from '../turntable.js';

const black=0x141123, dark=0x401d23, wood=0x933d20, oak=0xcc6d2f, brass=0xe99125;
const gold=0xffcf69, bone=0xfff2ca, teal=0x22ecda, sea=0x146878, purple=0xb367ff;
const tau=Math.PI*2;
const varnish=new T.MeshStandardMaterial({ vertexColors:true, roughness:.31, metalness:.27, flatShading:true });
const palette=new Map();
function paint(color) {
  if (!palette.has(color)) {
    const lit=[teal,0x85ebff,0xff7089,0xf588ff,purple].includes(color);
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
  const between=(color,a,b,r) => {
    const start=new T.Vector3(...a), end=new T.Vector3(...b);
    const part=cylinder(color,...start.clone().lerp(end,.5).toArray(),r,start.distanceTo(end),0,0,r,9);
    part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize());
  };
  draw({cube,cylinder,ring,ball,between,put});
  return mergeParts(group,varnish);
}

export const INSTRUMENTS=['bell','guitar','harp','drum','disc','organ'];
const instruments = {
  bell({put,ring,ball,cylinder,cube}) {
    const profile=[[.08,.58],[.27,.55],[.39,.43],[.44,.2],[.48,-.12],[.56,-.24],[.65,-.31],
      [.65,-.39],[.56,-.39],[.48,-.32],[.39,-.11],[.29,.29],[.11,.46],[.08,.58]];
    put(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),40),brass,0,0,0);
    cylinder(black,0,-.28,0,.53,.02);
    for(const [y,r] of [[-.37,.65],[-.22,.55],[.31,.42],[.49,.34]]) ring(gold,0,y,0,r,.029,Math.PI/2);
    ring(gold,0,.63,0,.13,.049);
    cylinder(dark,0,-.36,0,.051,.25);
    ball(gold,0,-.48,0,.128);
    cube(dark,0,.07,.44,.29,.29,.07,Math.PI/4);
    cube(purple,0,.07,.49,.19,.19,.05,Math.PI/4);
    for (const x of [-.27,.27]) ball(gold,x,.06,.359,.043);
  },
  guitar({cube,cylinder,ball,between}) {
    const red=0xbb192c;
    for(const side of [-1,1]) {
      ball(red,side*.157,-.345,.01,.264,1.09,1);
      ball(red,side*.146,-.078,.006,.187);
      between(red,[side*.21,-.12,0],[side*.303,.086,0],.078);
    }
    cube(0x722221,0,-.256,0,.46,.62,.28,0,.1);
    cube(gold,.018,-.212,.231,.266,.446,.042,-.13,.05);
    cube(dark,0,.272,.119,.151,.861,.086);
    cube(red,0,.731,.113,.164,.242,.11,-.19);
    for(let i=0;i<10;i++)cube(gold,0,.015+.065*i,.17,.147,.012,.01,0,0);
    for(let i=0;i<3;i++) {
      cube(black,0,-.114-i*.122,.264,.235,.061,.031);
      for(const side of [-1,1]) ball(gold,side*.106,.675+i*.065,.12,.035);
    }
    for(let i=0;i<4;i++) between(bone,[(i-1.5)*.025,-.36,.29],[(i-1.5)*.025,.766,.181],.004);
    for(let i=0;i<2;i++) cylinder(gold,.21,-.335-.086*i,.275,.034,.032,0,Math.PI/2);
  },
  harp({between,cube,ball,ring}) {
    between(brass,[.37,-.5,0],[-.43,.33,0],.087);
    between(gold,[.37,-.55,0],[.45,.57,0],.068);
    between(gold,[-.43,.33,0],[-.06,.37,0],.074);
    between(gold,[-.06,.37,0],[.43,.61,0],.079);
    for(let i=0;i<8;i++){
      const x=-.33+.09*i;
      between(i%3===0?teal:bone,[x,-x-.119,.02],[x,x<0?.34:.37+x*.495,.02],.011);
      ball(sea,x,-x-.119,.089,.023);
    }
    cube(brass,.34,-.54,0,.44,.12,.3);
    for(const [x,y] of [[.43,.61],[-.43,.33],[.38,-.48]]){ring(gold,x,y,.04,.109,.032);ball(teal,x,y,.067,.085);}
  },
  drum({between,cylinder,ring,ball}) {
    cylinder(0x9e2e39,0,-.07,0,.588,.7);
    cylinder(bone,0,.294,0,.58,.04);
    for(const y of [-.41,.26])ring(gold,0,y,0,.585,.054,Math.PI/2);
    for(let i=0;i<12;i++){
      const a=tau*i/12,b=a+tau/12;
      between(oak,[.605*Math.cos(a),i%2?.26:-.41,.605*Math.sin(a)],[.605*Math.cos(b),i%2?-.41:.26,.605*Math.sin(b)],.019);
      ball(brass,.606*Math.cos(a),i%2?.24:-.37,.606*Math.sin(a),.048);
    }
    for(const s of [-1,1]){
      between(oak,[s*.71,.75,-.22],[s*.15,.395,.19],.039);
      ball(gold,s*.15,.4,.19,.085);
    }
  },
  disc({ring,ball,cube,cylinder,between}) {
    cube(sea,0,-.055,-.078,1.33,1.28,.13,0,.08);
    cylinder(black,-.052,0,.015,.56,.052,0,Math.PI/2);
    for(let i=0;i<7;i++)ring(i%2?0x544074:0x254887,-.052,0,.047,.25+i*.048,.009);
    cylinder(purple,-.052,0,.06,.185,.024,0,Math.PI/2);
    ring(0xf588ff,-.052,0,.082,.11,.014);
    ball(gold,-.052,0,.078,.043);
    between(gold,[.51,.46,.11],[.388,-.022,.12],.033);
    between(gold,[.388,-.022,.12],[.253,-.18,.12],.028);
    ball(brass,.51,.46,.09,.083);
    cube(gold,.223,-.175,.117,.114,.18,.062,-.65);
    for(let i=0;i<6;i++)cube(i===0?teal:gold,-.48+i*.125,-.601,.01,.08,.063,.04);
  },
  organ({cylinder,cube,ring}) {
    for(let i=-3;i<=3;i++) {
      const h=1.17-Math.abs(i)*.165;
      cylinder(i%2?brass:0xe3dabe,i*.179,h/2-.35,0,.075,h);
      cylinder(black,i*.179,h-.35,0,.059,.003);
      ring(gold,i*.179,h-.35,0,.079,.017,Math.PI/2);
      cube(sea,i*.179,-.136,.069,.086,.119,.038);
    }
    cube(0x24437a,0,-.384,.042,1.374,.23,.34);
    cube(brass,0,-.242,.04,1.419,.078,.376);
    for(let i=-5;i<=5;i++){
      cube(bone,i*.111,-.353,.28,.101,.224,.165);
      if(![-5,-2,1,5].includes(i))cube(black,i*.111+.056,-.311,.365,.056,.14,.062);
    }
    cube(0x85ebff,0,-.52,.169,1.3,.04,.065);
  },
};
const prototypes=new Map();
export function instrument(name) {
  if (!prototypes.has(name)) prototypes.set(name,joint(instruments[name]));
  return prototypes.get(name).clone();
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
    this.items={box:this.box.root};
  }
  show(host,id,reduced,quality) {
    this.attach(host,host,reduced,quality);
    if (!this.render) return;
    if (this.object) this.scene.remove(this.object);
    this.id=id;
    this.object=this.items[id] ||= instrument(id);
    this.scene.add(this.object);
    this.camera.lookAt(0,id==='box'?.446:.06,0);
    this.angle=this.goal=this.front=id==='box'?-.34:id==='guitar'?.22:-.12;
    this.dirty=true;
  }
  span(w,h) {return (this.id==='box'?1.69:1.064)*Math.max(1,1.132*h/w);}
  draw(t,dt,fx) {
    if (!this.begin(dt)) return;
    const time=this.soft ? 2.38 : t;
    const intro=T.MathUtils.smoothstep(time,0,.9);
    const item=this.object, box=this.id==='box';
    const breaking=fx==='break' ? T.MathUtils.smoothstep(time,.9,2.32) : 0;
    const pulse=Math.exp(-4*Math.abs(time-.33)) + Math.exp(-5*Math.abs(time-.67));
    item.rotation.y=this.angle+(this.soft?0:.23*Math.sin(time*.85)-(1-intro)*.71);
    item.position.y=this.soft?0:Math.sin(time*1.9)*.045;
    item.rotation.z=this.id==='guitar'?-.57:this.id==='disc'?.15*time:!box?.065*Math.sin(time*2):0;
    item.rotation.x=this.id==='disc'?-.24:0;
    item.scale.setScalar(1-(1-intro)*.32);
    this.aura.color.set(box?teal:gold);
    this.aura.intensity=(.17+.10*Math.cos(time*4)+pulse*.42)*(1-breaking);
    if (box) {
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
