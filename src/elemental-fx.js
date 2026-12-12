import { flightPose } from './encounter-motion.js';
import { leapCounter } from './impact-moves.js';

const tau=Math.PI*2;
const clamp=v=>Math.max(0,Math.min(1,v));
const {sin,cos}=Math;
const light=0xfff8d7,armedColor=0x52ffcc;
export const elements={
  ruins:  {kind:'bell',    bright:0xffde93,deep:0xbc68ff},
  forge:  {kind:'meteor',  bright:0xffdc57,deep:0xff5118},
  abyss:  {kind:'tide',    bright:0x80fff5,deep:0x0281e2},
  garden: {kind:'roots',   bright:0xcbff73,deep:0xff3562},
  storm:  {kind:'bolt',    bright:0x93ffff,deep:0x4881ff},
  frost:  {kind:'glacier', bright:0xd0fcff,deep:0x59b0ff},
};

function lightning(f,x,y,z,tx,ty,tz,seed,w,color) {
  let px=x,py=y,pz=z;
  for (let j=1;j<=6;j++) {
    const u=j/6,d=sin(u*Math.PI)*.39;
    const qx=x+(tx-x)*u+d*sin(j*65+seed), qy=y+(ty-y)*u, qz=z+(tz-z)*u+d*cos(j*71+seed);
    f.line(px,py,pz,qx,qy,qz,w,j%3?color:0xffffff);
    px=qx;py=qy;pz=qz;
  }
}

// Four tall inward corners survive occlusion by both Spark and a planted
// bomb. The ring turns mint only when the fuse can last until impact.
function target(f,w,state,t) {
  const {x,z}=w.slam.to;
  const armed=state==='armed';
  const hue=armed?armedColor:state==='short'?0xff5235:0xffc627;
  const pulse=sin(t*8)*.046;
  const radius=.724+pulse;
  f.polygon(x,.168,z,radius,4,Math.PI/4,.164,0x270d24);
  f.polygon(x,.222,z,radius,4,Math.PI/4,.094,hue);
  for (let i=0;i<4;i++) {
    const a=i*tau/4+Math.PI/4,X=cos(a),Z=sin(a);
    const y=.28+pulse*1.4;
    const r=radius+.14;
    for (const sign of [-1,1]) {
      const tipX=x+X*r-Z*.17*sign,tipZ=z+Z*r+X*.17*sign;
      f.line(tipX,y+.19,tipZ,x+X*.608,y,z+Z*.608,.107,hue);
      f.line(tipX,y+.22,tipZ,x+X*.63,y+.048,z+Z*.63,.048,light);
    }
  }
}

function fractures(f,w,t) {
  const pressure=clamp(1-w.timer/w.duration);
  for (const p of w.cracks || []) {
    const height=p.tile===2?.856:.949;
    const size=.61+.044*sin(t*7);
    f.line(p.x-.3,height,p.z-.05,p.x-.03,height+.014,p.z+.081,.052,0xff672f);
    f.line(p.x-.03,height,p.z+.081,p.x+.25,height,p.z-.16,.054,0xffe1a1);
    for (const side of [-1,1])
      f.piece('bar',p.x+side*size*.55,height+.054,p.z+.212,.065,.046,.245,0xff8a48,0,side*.52);
    if (p.tile===1) {
      const whiteHot=pressure>.78?0xfff3ab:0xff9442;
      const width=.045+.054*pressure;
      // Readable from behind the slab and from the fixed high camera.
      f.polygon(p.x,height+.05,p.z,.612,4,Math.PI/4,width,whiteHot);
      f.line(p.x-.28,height+.047,p.z-.33,p.x+.13,height+.047,p.z+.405,width,whiteHot);
      f.line(p.x+.13,height,p.z+.444,p.x-.13,.27,p.z+.444,width,0xff6839);
      f.piece('gem',p.x+.012,height+.24,p.z,.124,.29,.121,whiteHot,0,t);
    }
  }
}

export function prepareStrike(f,scene,w,element) {
  const g=scene.game,soft=scene.reducedMotion,t=soft?0:scene.time;
  const {kind,bright,deep}=element;
  const k=clamp(1-w.timer/w.duration);
  const pose=flightPose(w);
  if (w.slam?.jump) target(f,w,leapCounter(g,w),t);
  fractures(f,w,t);
  if (!pose || soft || !g.finale) return;
  const {x,z,u,lift,peak}=pose;
  const mini=!!w.champion;
  const n=scene.quality?10:6;
  const radius=(mini?1.03:1.33)+sin(k*Math.PI)*.26-peak*.34;
  // Tilted orbits close towards the casting joint before take-off.
  for (let i=0;i<n;i++) {
    const ratio=i/n, angle=tau*ratio+t*(kind==='bolt'?5:2.85);
    const h=lift+.38+((k*2.05+ratio)%1)*(mini?1.85:2.39);
    const r=radius*(.86+.15*sin(angle*2.3+k));
    const X=x+cos(angle)*r,Z=z+sin(angle)*r;
    const wisp=kind==='tide',bud=kind==='roots',ice=kind==='glacier';
    const size=.111+sin(k*Math.PI)*.084;
    if (kind==='bolt' && i%3===0)
      lightning(f,X,h,Z,x,lift+.7,z,Math.floor(t*11)+i,.04,bright);
    else if (kind==='bell' && i%3===0) {
      f.piece('bar',X,h,Z,.225,.251,.055,0xeb9b37,0,-angle+t,.78);
      f.piece('gem',X,h,Z,.195,.47,.195,bright,0,-angle+t);
    } else {
      f.piece('gem',X,h,Z,size,ice?.57:wisp?.432:.28,size,i%2?bright:deep,
        bud?1.14:ice?.26:.52,-angle,1.25*peak);
    }
    if ((i%2===0 || wisp) && scene.quality)
      f.line(X,h,Z,x+cos(angle-.48)*r,h-.185,z+sin(angle-.48)*r,.06,deep,true);
  }
  if (u<=0 || !w.slam.jump) return;
  // A broken ribbon links the silhouette back to the take-off tile. Dropping
  // the final segment keeps the player's escape tiles clear of the trail.
  for (let s=1;s<=6;s++) {
    const v=clamp(u-.045*s),p=v*v*(3-2*v);
    const height=4*v*(1-v);
    const h=.66+w.slam.height*(kind==='tide'?Math.sqrt(height):height);
    const sx=w.slam.from.x*(1-p)+w.slam.to.x*p;
    const sz=w.slam.from.z*(1-p)+w.slam.to.z*p;
    f.piece('gem',sx+.17*sin(t*10+s),h,sz+.24*cos(t*10+s),.45-s*.048,.52-s*.055,.45-s*.048,
      s%2?deep:bright,t,s,t*s);
  }
}

// Deposits travel outwards from the real breaking edge. Nothing in this
// effect crosses a playable tile or becomes a new source of damage.
export function rimSpray(f,g,cells,element,age,quality) {
  const {kind,bright,deep}=element;
  const cx=(g.width-1)*.5, cz=(g.height-1)*.5;
  const skip=Math.max(1,Math.ceil(cells.length/(quality?38:18)));
  for (let i=0;i<cells.length;i+=skip) {
    const p=cells[i],seed=p.x*37+p.z*9;
    const u=clamp((age-.041*p.edge-.047*(1+sin(seed)))/1.13);
    if (u<=0 || u>=1) continue;
    const dx=(p.x-cx)/cx,dz=(p.z-cz)/cz;
    const stretch=sin(u*Math.PI);
    const speed=1.28+sin(seed*3)*.46;
    const x=p.x+dx*(.32+u*2.33)*speed, z=p.z+dz*(.32+u*2.33)*speed;
    const y=.22+u*(4.52+speed*2.1)-u*u*10.24;
    const width=(.134+.07*speed)*(1-u*u);
    const tailY=.16-u*u*7;
    if (kind==='bolt' && i%3===0 && u<.56) {
      lightning(f,x,y,z,p.x,tailY,p.z,seed+Math.floor(u*19),width*.24,bright);
    } else f.line(x,y,z,p.x+dx*.2,tailY,p.z+dz*.2,width*.37,deep,true);
    const frost=kind==='glacier',bloom=kind==='roots';
    const h=frost?.92:bloom?.36:kind==='tide'?.56:.43;
    const spin=seed+u*(bloom?5:2.4);
    f.piece('gem',x,y,z,width*(bloom?1.63:1),h*(1-u*.68),width,bright,
      dz*.31+stretch*(bloom?.95:.18),spin,-dx*.51);
    if (quality) {
      const r=width*.48;
      f.piece('gem',x+sin(seed)*.41,y+stretch*.55,z+.28*cos(seed),r,r*2.94,r,
        i%2?deep:light,spin,0,spin);
    }
  }
}

// Each mark lands an element, not an extra damage event. Tall elements are
// sampled sparsely along large rows. No new marker appears on a safe tile.
export function elementalImpact(f,cells,element,age,quality,seed) {
  const {kind,bright,deep}=element;
  const stride=Math.max(1,Math.ceil(cells.length/(quality?14:6)));
  for (let i=0;i<cells.length;i+=stride) {
    const {x,z}=cells[i];
    const delay=(i%5)*.016;
    const u=clamp((age-delay)/.62);
    if (u<=0 || u>=1) continue;
    const d=1-u;
    const height=Math.min(1,u*8)*d;
    const a=i*1.754+seed;
    const X=cos(a),Z=sin(a);
    if (kind==='glacier') {
      const h=(1.4+.89*sin(a)**2)*height;
      f.piece('gem',x,h*.45,z,.487*d,h*1.55,.487*d,deep,.19,2*a);
      f.piece('gem',x-.126,h*.63,z,.235*d,h,.2*d,bright,-.23,2*a);
      f.piece('gem',x+X*.28,h*.26,z+Z*.28,.276*d,h*.88,.31*d,0x9edaff,.51,-a);
    } else if (kind==='roots') {
      const h=1.54*height;
      f.line(x,.02,z,x+X*.27,h,z+Z*.27,.28*d,0x64c037,true);
      for (let j=0;j<4;j++) {
        const b=a+j*tau*.25;
        f.piece('gem',x+X*.27+.19*cos(b),h*.86,z+Z*.27+.19*sin(b),.264*d,.54*d,.255*d,deep,1.16,-b);
      }
      f.piece('gem',x+X*.27,h,z+Z*.27,.313*d,.36*d,.313*d,bright);
    } else if (kind==='bolt') {
      if (u<.51) {
        lightning(f,x,.124,z,x+.21,4*d+.38,z-.21,Math.floor(age*18)+i,.134*d,deep);
        lightning(f,x,.127,z,x-.24,2.86*d,z+.43,Math.floor(age*18)+i,.073*d,bright);
      }
      f.piece('gem',x,.14+d,z,.27*d,.53*d,.236*d,light,a,u*9);
    } else if (kind==='meteor') {
      f.piece('gem',x+.12*X,height,z+.12*Z,.473*d,2.44*height,.396*d,0xff4818,-.31,-a);
      f.piece('gem',x-.085*X,height*.59,z-.085*Z,.314*d,1.83*height,.43*d,bright,.17,-a);
      f.piece('bar',x+.35*X*u,height*2.73,z+.35*Z*u,.19*d,.243*d,.191*d,0xa13a28,6*u,a,8*u);
    } else if (kind==='tide') {
      for (let j=0;j<3;j++) {
        const b=a+u*6+j*tau/3;
        f.line(x+cos(b)*.32,u*.9,z+sin(b)*.32,x+.28*cos(b+.83),.21+height*1.59,z+.28*sin(b+.83),
          .22*d,j?bright:deep,true);
      }
      f.piece('gem',x,.19+u*1.96,z,.38*d,.46*d,.42*d,bright,0,tau*u);
    } else {
      // Bronze strike with its descending diamond and outward pairs of chimes.
      f.piece('gem',x,height*.72,z,.56*d,1.57*height,.52*d,deep,0,tau*u);
      for (const sign of [-1,1]) {
        f.line(x+sign*.13*X,.21,z+sign*.13*Z,x+sign*.38*X,height*1.57,z+sign*.38*Z,.105*d,bright);
        f.piece('gem',x+sign*.41*X,height*1.68,z+sign*.41*Z,.241*d,.48*d,.24*d,bright);
      }
    }
  }
}
