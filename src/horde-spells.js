const {sin,cos}=Math;
const tau=Math.PI*2;

// The end points come from the warning, not the moving creature. A last
// second dodge must not also redirect a projectile that is already in flight.
export function hordeSpell(f,w,soft) {
  const {source:a,target:b}=w;
  if (!a || !b || w.champion) return;
  const kind=a.tipo,k=Math.min(1,Math.max(0,1-w.timer/w.duration));
  const t=soft?.54:k;
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  const h=.39+.55*(1-t)+sin(t*Math.PI)*(kind==='spore'?2.43:1.03);
  if (kind==='weaver') {
    const size=.47+.17*t;
    const hue=0xe479ff;
    f.polygon(b.x,.16,b.z,size,6,0,.033,0xffd2ff);
    f.polygon(b.x,.16,b.z,size*.49,6,0,.029,hue);
    for (let i=0;i<3;i++) {
      const angle=i*tau/6,dx=cos(angle)*size,dz=sin(angle)*size;
      f.line(b.x-dx,.167,b.z-dz,b.x+dx,.167,b.z+dz,.024,0xec8fff);
    }
    if (soft) return;
    f.line(a.x,.85,a.z,x,h,z,.037,0xab4bdc);
    f.line(x,h,z,b.x,.24,b.z,.024,0xffb0fc);
    f.piece('gem',x,h,z,.32,.48,.32,0xffc3fb,t*5,t*7);
  } else if (kind==='wisp') {
    if (soft) return;
    for (let i=0;i<6;i++) {
      const u=Math.max(0,t-i*.034),r=(6-i)*.068;
      const px=a.x+(b.x-a.x)*u,pz=a.z+(b.z-a.z)*u;
      const wave=sin(Math.PI*u)*.327;
      f.piece('gem',px+wave*cos(u*14),h+sin(i+t*12)*r*.45,pz+wave*sin(u*14),
        r,r*1.43,r,i===0?0xeffff8:i===1?0x60fff4:0x249fe7,i,u*6);
    }
  } else if (kind==='spore') {
    if (!soft) {
      const r=.196+.14*sin(t*Math.PI);
      f.piece('gem',x,h,z,r*1.31,r*2.08,r*1.38,0xdced45,t*5,t*3);
      for (let i=0;i<3;i++) {
        const u=t*6+i*tau/3;
        f.piece('gem',x+r*.74*cos(u),h-.08,z+r*.74*sin(u),.14,r*1.59,.131,0x64ed4b,.78,-u);
      }
    }
    for (const c of w.cells) {
      const size=(soft?.29:.1+.47*t*t);
      f.piece('gem',c.x,size*.42,c.z,size*.47,size,size*.47,0xffae1e);
    }
  }
}

export function channel(f,scene,entity) {
  const {type,x,z}=entity;
  const t=scene.reducedMotion?0:scene.time;
  if (entity.mending>0) {
    const caster=scene.objects.get(entity.id);
    const px=caster?caster.position.x-f.group.position.x:x,pz=caster?caster.position.z-f.group.position.z:z;
    const k=1-entity.mending/1.1;
    let count=0;
    for (const target of scene.game.enemies) {
      if (target===entity || target.type==='oracle' || target.hp>=target.maxHp || target.hp<=0 ||
          Math.abs(target.x-x)+Math.abs(target.z-z)>4) continue;
      const obj=scene.objects.get(target.id);
      const tx=obj?obj.position.x-f.group.position.x:target.x,tz=obj?obj.position.z-f.group.position.z:target.z;
      let sx=px,sz=pz,sy=1.18;
      const n=scene.reducedMotion?3:9;
      for (let i=1;i<=n;i++) {
        const u=i/n,qx=px+(tx-px)*u,qz=pz+(tz-pz)*u;
        const h=1.18-u*.38+sin(Math.PI*u)*(.54+sin(t*8+u*8)*.11);
        f.line(sx,sy,sz,qx,h,qz,Math.abs(u-k)<.15?.105:.04,i%2?0x47f9ae:0xaaffe6);
        sx=qx;sy=h;sz=qz;
      }
      f.polygon(tx,.16,tz,.57,6,t*.6,.036,0x74ffda);
      if (++count>=3) break;
    }
    f.piece('bar',px,1.57,pz,.54,.134,.118,0x9bffdb);
    f.piece('bar',px,1.57,pz,.135,.54,.118,0xc2ffe0);
  }
  if (type==='ember' && entity.windup>0 && !scene.reducedMotion) {
    const [dx,dz]=entity.chargeDir;
    for (let i=0;i<5;i++) {
      const d=.35+((i*.21+t*1.6)%1)*.89;
      const h=.39+sin(t*9+i*17)*.21;
      const side=(i%2?1:-1)*.22;
      f.line(x-dx*.32+dz*side,h,z-dz*.32-dx*side,x-dx*d+dz*side,h+.37,z-dz*d-dx*side,
        .15,i%2?0xff5e24:0xffbf3e,true);
    }
  }
  if (type==='mimic' && !entity.awake) {
    const u=(t*.93+entity.id*.4)%1;
    if (u<.36) {
      const r=.22*sin(u/.36*Math.PI);
      f.piece('gem',x,1.07,z,r*.41,r*1.91,r*.51,0xffeb69);
      f.piece('gem',x,1.07,z,r*1.54,r*.44,r*.42,0xfffaf2);
    }
  }
}

export function net(f,x,z,slow) {
  const k=Math.min(1,slow*4);
  for (let i=0;i<2;i++) f.polygon(x,.24+.24*i,z,.568-i*.076,6,.44*i,.052*k,i?0xffceff:0xcd69ff);
  for (let i=0;i<6;i++) {
    const u=i*tau/6;
    f.line(x+.69*cos(u),.12,z+.69*sin(u),x+.49*cos(u+.44),.48,z+.49*sin(u+.44),.041*k,0xebaeff);
  }
}

// One contact beat, shared by the arena and the rotating field-book model.
// It only fires on a registered hit or block, never just from proximity.
export function contactBurst(f,type,x,z,age) {
  const u=age/.44;
  if (u>=1 || u<0) return;
  const d=1-u,pop=sin(u*Math.PI);
  if (type==='slime') {
    for (let i=0;i<9;i++) {
      const a=i*tau/9,r=.41+u*.56;
      const h=.18+pop*(.46+.19*sin(i*7));
      f.piece('gem',x+r*cos(a),h,z+r*sin(a),.16*d,.27*d,.16*d,i%2?0xb158ff:0xffb1ff,1-u*2,-a);
    }
    f.polygon(x,.08,z,.43+u*.56,10,.4,.091*d,0xd981ff);
  } else if(type==='beetle' || type==='ember') {
    const fire=type==='ember';
    for(let j=0;j<8;j++) {
      const a=j*tau/8,r=.36+u*.59,h=.19+pop*(fire?.66:.24);
      const color=j%2?0xffcd53:fire?0xff4416:0xb9edff;
      f.line(x+cos(a)*r,h,z+sin(a)*r,x+cos(a)*(r+.34*d),h+(fire?.46:.07)*d,z+sin(a)*(r+.34*d),d*.156,color,true);
    }
  } else if(type==='mimic') {
    for(const side of [-1,1]) for(let i=0;i<5;i++) {
      const a=(i-2)*.61+side*Math.PI/2, r=.54+u*.35;
      const y=.6+side*.36*(1-pop);
      f.piece('gem',x+r*cos(a),y,z+r*sin(a),.16*d,.49*d,.15*d,i===2?0xff6270:0xffeaaf,side*.3,-a,0);
    }
  } else if(type==='weaver') {
    const radius=.4+u*.49;
    f.polygon(x,.14,z,radius,6,0,.057*d,0xf9ccff);
    for(let j=0;j<6;j++) {
      const a=j*tau/6;
      f.line(x+cos(a)*.33,.18,z+sin(a)*.33,x+cos(a)*radius,.14+.48*pop,z+sin(a)*radius,.069*d,0xeb86ff);
    }
  } else if(type==='oracle') {
    const y=1.16+.42*u;
    f.piece('bar',x,y,z,.48*d,.12*d,.12*d,0x65ffbf);
    f.piece('bar',x,y,z,.12*d,.48*d,.12*d,0x65ffbf);
    f.polygon(x,.23,z,.37+u*.47,8,u,.053*d,0xc8ffed);
  }
}
