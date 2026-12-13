import * as THREE from 'three';
import { mergeParts } from './arena-actors.js';

// The camp is viewed at about 60 pixels per world unit. Broad colour blocks
// keep each prop readable there. Bake static pieces once, leave only the
// moving hinges (page, wings and handle) and one instanced particle layer.
const orb = new THREE.SphereGeometry(1,12,8);
const block = new THREE.BoxGeometry(1,1,1);
const rod = new THREE.CylinderGeometry(1,1,1,12);
const cone = new THREE.ConeGeometry(1,1,12);
const gold=0xffb120, honey=0xffd966, ink=0x191335, teal=0x00a6a0, sky=0x45e8ff;
const white=0xfff4cb;
const part = (root, geometry, color, x,y,z, w,h,d) => {
  const item=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,emissiveIntensity:0}));
  item.position.set(x,y,z);
  item.scale.set(w,h,d);
  root.add(item);
  return item;
};

function wateringCan() {
  // Local origin is the grip, not the centre of the tank.
  const can=new THREE.Group();
  const bow=new THREE.TorusGeometry(.142,.024,6,18,Math.PI);
  part(can,bow,gold,.018,-.136,.045,1,1,1);
  part(can,rod,0x03465a,.08,-.227,.045,.168,.226,.164);
  part(can,rod,teal,.08,-.218,.045,.17,.195,.167);
  for(const y of [-.114,-.325]) part(can,rod,gold,.08,y,.045,.178,.031,.175);
  part(can,rod,0x162942,.08,-.097,.045,.134,.01,.134);
  part(can,block,honey,.08,-.219,.215,.092,.092,.02).rotation.z=.785;
  part(can,rod,teal,.368,-.149,.05,.045,.332,.045).rotation.z=-1.05;
  part(can,new THREE.CylinderGeometry(.097,.041,.108,12),gold,.525,-.061,.05,1,1,1).rotation.z=-1.05;
  part(can,rod,0x174359,.566,-.037,.05,.08,.012,.08).rotation.z=-1.05;
  return mergeParts(can);
}

function songbird() {
  // +Y is up, the feet are on the pivot and the beak points to the left.
  const bird=new THREE.Group();
  for(const z of [-.047,.047]) part(bird,orb,gold,-.01,.016,z,.046,.018,.02);
  part(bird,orb,0x087ddc,.005,.117,0,.152,.119,.115);
  part(bird,orb,white,-.045,.096,0,.118,.092,.115);
  part(bird,orb,0x0cbde4,-.059,.207,0,.135,.122,.122);
  part(bird,cone,gold,-.218,.189,0,.045,.13,.043).rotation.z=1.57;
  for(const z of [-.106,.106]) {
    part(bird,orb,ink,-.118,.226,z,.032,.036,.019);
    part(bird,orb,white,-.128,.24,z*1.135,.01,.011,.009);
    part(bird,orb,0xff7651,-.087,.171,z,.032,.019,.012);
  }
  part(bird,orb,sky,-.002,.324,0,.077,.033,.034).rotation.z=.63;
  part(bird,orb,0x1667dd,.174,.152,0,.131,.038,.052).rotation.z=.42;
  mergeParts(bird);
  for(const side of [-1,1]) {
    const wing=new THREE.Group();
    wing.name='wing'+side;
    part(wing,orb,0x124cb7,.023,0,.048*side,.103,.048,.094);
    part(wing,orb,sky,.041,-.002,.106*side,.081,.029,.065);
    mergeParts(wing);
    wing.position.set(.022,.167,.078*side);
    bird.add(wing);
  }
  return bird;
}

function fieldGuide() {
  const book=new THREE.Group();
  for(const s of [-1,1]) {
    part(book,block,0x441a37,.153*s,0,.024,.317,.336,.048).rotation.y=-s*.27;
    part(book,block,0xb73233,.153*s,0,.051,.3,.31,.027).rotation.y=-s*.27;
    part(book,block,white,.153*s,.009,-.025,.293,.307,.056).rotation.y=-s*.27;
    for(const y of [-.126,.126]) part(book,block,gold,.15*s,y,.072,.284,.015,.013).rotation.y=-s*.27;
  }
  part(book,block,gold,0,0,.018,.042,.332,.056);
  part(book,block,honey,.16,0,.076,.103,.103,.017).rotation.set(0,-.27,.785);
  mergeParts(book);
  const page=new THREE.Group();
  page.name='page';
  part(page,block,white,.14,0,0,.285,.307,.01);
  for(const y of [-.08,-.04,.008,.07]) part(page,block,0xd7a770,.143,y,.008,.181,.012,.003);
  mergeParts(page);
  page.position.z=-.095;
  book.add(page);
  return book;
}

function chimeMallet() {
  // The grip is the pivot, so the bell and its spark land together.
  const handle=new THREE.Group();
  part(handle,rod,0x813c32,0,.18,0,.049,.74,.049);
  for(const y of [-.15,.34]) part(handle,rod,honey,0,y,0,.066,.066,.066);
  part(handle,block,ink,0,.52,0,.38,.245,.2);
  for(const x of [-.18,.18]) part(handle,block,gold,x,.52,0,.075,.27,.23);
  part(handle,block,sky,0,.52,.108,.126,.126,.043).rotation.z=.785;
  return mergeParts(handle);
}

function flower(color) {
  const plant=new THREE.Group();
  part(plant,rod,0x139651,0,.075,0,.016,.16,.016);
  for(const s of [-1,1]) part(plant,orb,0x69e05d,.052*s,.067,0,.073,.027,.027).rotation.z=s*.6;
  for(let i=0;i<5;i++) {
    const a=i*Math.PI*.4;
    part(plant,orb,color,.063*Math.sin(a),.179+.061*Math.cos(a),0,.043,.049,.044);
  }
  part(plant,orb,honey,0,.177,.042,.046,.045,.04);
  return mergeParts(plant);
}

const smooth=THREE.MathUtils.smoothstep;
// Copy the hinges, but bake each prop's geometry just once for all visitors.
const models=new Map();
function prop(factory) {
  if (!models.has(factory)) models.set(factory,factory());
  return models.get(factory).clone();
}
function flowerbed() {
  const flowers=new THREE.Group();
  [0xff5466,white,0xff7e20].forEach((color,i)=>{
    const bud=flower(color);
    bud.position.set(.852+i*.216,-.012,1.1+Math.sin(i*1.7)*.14);
    flowers.add(bud);
  });
  return flowers;
}
const dropsShape=new THREE.OctahedronGeometry(1);
export const strikeBeat=t=>Math.pow(Math.max(0,Math.cos((t-.8)*Math.PI*2/.85)),3);
export class CampProps {
  constructor(scene) {
    this.can=prop(wateringCan);
    this.bird=prop(songbird);
    this.wings=[-1,1].map(side=>this.bird.getObjectByName('wing'+side));
    this.book=prop(fieldGuide);
    this.page=this.book.getObjectByName('page');
    this.flowers=prop(flowerbed);
    this.mallet=prop(chimeMallet);
    this.drops=new THREE.InstancedMesh(dropsShape,new THREE.MeshBasicMaterial({color:sky,toneMapped:false}),26);
    this.drops.frustumCulled=false;
    this.drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.temp=new THREE.Object3D();
    this.tip=new THREE.Vector3();
    this.otherGrip=new THREE.Vector3();
    this.objects=[this.can,this.bird,this.book,this.flowers,this.mallet,this.drops];
    scene.add(...this.objects);
    this.hide();
  }
  hide() { for(const part of this.objects) part.visible=false; }
  draw(pose,state,gain) {
    const {age,duration,pose:activity}=state;
    this.hide();
    if (activity==='water') this.pour(pose,age,duration,gain);
    if (activity==='birds') this.perch(pose,age,duration,gain);
    if (activity==='read') this.openBook(pose,age,gain);
    if (activity==='cheer') this.sparkles(age);
    if (activity==='smith') {
      const mallet=this.mallet;
      mallet.visible=true;
      pose.hands[0].getWorldPosition(mallet.position);
      mallet.position.z+=.1;
      mallet.rotation.set(.14,-.14,.56+1.14*strikeBeat(age));
      mallet.scale.setScalar(gain);
    }
  }
  perch(pose,t,duration,gain) {
    const {bird,wings}=this;
    bird.visible=true;
    pose.hands[1].getWorldPosition(bird.position);
    const flight=1-smooth(t,.1,1.34)*smooth(duration-t,.3,1.24);
    const hop=.06*Math.max(0,Math.sin((t-2)*5))**5;
    bird.position.x+=.096+flight*.94;
    bird.position.y+=.084+flight*.75+.145*Math.sin(flight*Math.PI)+hop;
    bird.position.z+=.093+.18*flight;
    bird.scale.setScalar(gain);
    bird.rotation.y=.59+Math.sin(t*3)*.13;
    bird.rotation.z=.14*Math.sin(t*6)-.14*flight;
    const flap=1.27-(flight>.01 ? 1 : .22)*(.69+.75*Math.sin(t*35));
    wings[0].rotation.x=-flap;
    wings[1].rotation.x=flap;
  }
  openBook(pose,t,gain) {
    const {book,page}=this;
    book.visible=true;
    pose.hands[1].getWorldPosition(book.position);
    pose.hands[0].getWorldPosition(this.otherGrip);
    book.position.lerp(this.otherGrip,.5);
    book.position.z+=.185;
    book.position.y-=.035;
    book.rotation.set(.78+.035*Math.sin(t*4),-.09,.032*Math.cos(t*2));
    book.scale.setScalar(gain);
    page.rotation.y=.12+2.92*smooth(t%2.7,1,1.57);
  }
  pour(pose,t,duration,gain) {
    const {can,tip,drops,flowers}=this;
    can.visible=true;
    pose.hands[1].getWorldPosition(can.position);
    const tilt=smooth(t,.45,1.14)*smooth(duration-t,.57,1.16)*gain;
    can.rotation.set(0,-.19+.115*Math.sin(t*2),-.027-tilt*(.682+.049*Math.sin(t*4)));
    can.scale.setScalar(gain);
    can.localToWorld(tip.set(.57,-.035,.05));
    flowers.visible=true;
    flowers.children.forEach((bud,i)=>{
      bud.scale.setScalar(smooth(t,1.43+i*.39,2.14+i*.39)*gain);
      bud.rotation.z=.14*Math.sin(t*4+i);
    });
    if (tilt<.52) return;
    // Trace the shower out of the animated spout. The first 20 drops
    // accelerate under gravity and the last six bounce off the soil.
    drops.visible=true;
    drops.material.color.setHex(sky);
    for(let i=0;i<drops.count;i++) {
      const particle=this.temp, u=(t*2.8+i*.32)%1, s=Math.sin(71*i);
      const size=.022+.007*s;
      const x=tip.x+u*(.16+.15*s);
      particle.position.set(x, tip.y*(1-u*u),tip.z+u*(.72+.14*Math.cos(i)));
      if (i>=20) particle.position.set(x,.14*Math.sin(u*Math.PI),1.1+.09*s);
      particle.scale.set(size,size*(1+u*.88),size).multiplyScalar(smooth(tilt,.52,.83));
      particle.updateMatrix();
      drops.setMatrixAt(i,particle.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  }
  sparkles(age) {
    const {drops,temp}=this;
    const u=Math.max(0,Math.min(1,(age-.34)/1.18));
    if (!u || u===1) return;
    drops.visible=true;
    drops.material.color.setHex(0xffdd54);
    for(let i=0;i<drops.count;i++) {
      const a=i*2.4, speed=.78+.36*Math.sin(i*17), r=.57+speed*u;
      const size=(.026+.023*Math.sin(i*3)**2)*Math.sin(u*Math.PI);
      temp.position.set(Math.sin(a)*r,.87+u*(2.64+speed*.51)-2.77*u*u+.43*Math.cos(a),Math.cos(a)*.58);
      temp.scale.set(size,size*1.7,size);
      temp.updateMatrix();
      drops.setMatrixAt(i,temp.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  }
}
