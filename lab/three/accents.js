import { PI,TAU,signs,neon,metal,star,horizontal } from './shapes.js';
const {sin,cos,pow,max,min}=Math;
const smooth=t=>t*t*(3-2*t);
const ease=t=>smooth(max(0,min(1,t)));

// Graphic accents are modeled in 3D. They have local pivots like the rest
// of the figure, so they also work on the back side and in offline exports.
export function accents(g){
  const {glow,mid,edge}=g.kit;
  let serial=0;
  function accent(parent,position,start,end,move){
    const part=parent.child('Accent'+serial++,position);
    g.animate(({id,u})=>{
      const x=(u-start)/(end-start);
      part.visible=id==='Attack'&&x>0&&x<1;
      if(!part.visible)return;
      const amplitude=ease(x/.294)*ease((1-x)/.286);
      part.scale.setScalar(amplitude);
      move(part,x,amplitude);
    });
    return part;
  }
  if(g.index===0){
    // The downbeat hits the floor. The second wave follows the first.
    for(let j=0;j<2;j++){
      const ring=accent(g.root,[0,.09+.052*j,0],.477+.053*j,.837+.053*j,(o,x,a)=>{
        o.rotation.y=(j?1:-1)*x*.734;
        const s=ease(x/.51)*(1.64+.55*x)*(1-.98*ease((x-.904)/.096));
        o.scale.set(s,a,s);
      });
      ring.ring(neon(j?0xfec352:0xfa56ca),[0,0,0],1,.015,horizontal,48);
      for(let k=0;k<12;k++){
        const b=k*TAU/12;
        ring.jewel(neon(j?0x83fff1:glow),[sin(b),.06,cos(b)],[.049,.121,.061],[0,b,0]);
      }
    }
  }else if(g.index===1){
    for(const s of signs)for(let j=0;j<3;j++){
      const jet=accent(g.body,[s*.624,.12+.139*j,-.29],.152+j*.047,.797+j*.025,(o,x,a)=>{
        o.rotation.z=s*(.11*sin(2*TAU*x+j)-.139);
        o.scale.y*=.82+.21*sin(TAU*x+s+j);
      });
      const x=1.643-.251*j,y=.783+.392*j;
      jet.plume(j%2?0xff9412:0xff2831,[[0,0,0,.226],[s*.67,.354,-.185,.294],
        [s*x*.69,y*.684,-.242,.186],[s*x*.86,y*.747,-.116,.119],[s*x,y,-.307,.002]],.386);
      jet.plume(neon(j===1?0xffe776:0xff9c16),[[s*.362,.161,-.023,.128],
        [s*.719,.417,-.03,.138],[s*x*.81,y*.815,-.093,.004]],.43);
    }
  }else if(g.index===2){
    const wand=g.root.getObjectByName('Wand');
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      const spark=accent(wand,[0,.83,.498],.165+i*.018,.772+i*.023,(o,t)=>{
        const r=.33+.286*ease(t/.543);
        o.position.x+=r*sin(a+t*4.38);o.position.y+=r*cos(a+t*4.38);
        o.rotation.z=-2*TAU*t;
      });
      spark.cut(i%2?neon(0xff8de0):neon(0x9dfafa),[0,0,0],star(4,.116,.041),.051,undefined,.003);
      spark.jewel(metal(0xffd67c),[0,0,0],[.077,.079,.09]);
    }
  }else if(g.index===3){
    for(let i=0;i<10;i++){
      const a=(i/9-.5)*4.832;
      const leaf=accent(g.face,[sin(a),cos(a),.381],.402+i%3*.044,.829+i%4*.034,(o,t)=>{
        const reach=(.81+.344*sin(i*4.279))*ease(t/.788);
        o.position.x+=sin(a)*reach;
        o.position.y+=cos(a)*reach+.434*sin(t*PI);
        o.position.z+=t*.834;
        o.rotation.set(TAU*t+2*i,0,a-TAU*t);
      });
      leaf.plume(i%2?edge:0xff4567,[[0,-.209,0,.003],[0,.004,.024,.117],[0,.212,0,.001]],.36);
      leaf.ball(neon(0xf4f15c),[0,.033,-.104],.051);
    }
  }else if(g.index===4){
    for(const s of signs){
      const shock=accent(g.face,[1.092*s,.511,-.061],.164,.76,(o,t)=>{
        o.rotation.set(.238*cos(TAU*t*3),.113*sin(TAU*t*3),s*.211*cos(TAU*t*3));
        o.scale.y*=.886+.114*cos(6*t*TAU);
      });
      const zig=[[0,0,0],[s*.497,.361,.078],[s*.524,.044,.145],[s*.927,.316,.178],
        [s*.978,-.064,.288],[s*1.35,.148,.396]];
      shock.pipe(neon(0x6ffffa),zig,.043,7,29);
      shock.cut(neon(0xffe638),zig.at(-1),star(4,.208,.08),.051);
    }
  }else if(g.index===5){
    for(const s of signs)for(let j=0;j<3;j++){
      const crystal=accent(g.root,[s*(1.624-.364*j),.038,1.303+.329*j],
        .437+j*.044,.816+j*.048,(o,t,a)=>{o.scale.x*=1+.135*sin(TAU*t);});
      const h=1.261-.244*j;
      crystal.rod(mid,[0,.004,0],[s*.118,h*.693,0],.156,.211,5);
      crystal.rod(0x58d9f9,[s*.118,h*.692,0],[s*.199,h,0],.213,.004,5);
      crystal.jewel(neon(0xb6ffff),[s*.074,h*.486,.179],[.073,h*.291,.039],[0,0,-s*.166]);
    }
  }
}
