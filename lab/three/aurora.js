import { Dancer } from './motion.js';
import { PI,TAU,signs,tag,neon,metal,ink,star,horizontal } from './shapes.js';
const {sin,cos}=Math;
const deep=0x1d2957,indigo=0x49368f,denim=0x416bc2,cyan=0x2ecae4,ice=0x99e9ff;
const snow=0xf5fbff,orchid=0x9c88f5,shade=0x86b5ff,frost=neon(0x79ffff),glow=neon(0xff84fe);
const kit={dark:deep,mid:shade,edge:snow,glow:0x74ffff};
function icicle(g,origin,r,h,tint,angle=0){
  const [x,y,z]=origin;
  const at=d=>[x+sin(angle)*d*h,y+cos(angle)*d*h,z];
  g.rod(denim,at(-.08),at(.188),r*.76,r,6);
  g.rod(tint,at(.17),at(.731),r,r*.877,6);
  g.rod(ice,at(.69),at(1),r*.923,.006,6);
  g.rod(snow,at(.816),at(1.017),r*.623,.003,6);
  for(const s of signs)g.jewel(frost,[...at(.482).slice(0,2),z+s*r*.906],
    [r*.274,h*.185,r*.171],[0,0,-angle]);
}
function mane(g){
  const h=g.face;
  h.ball(denim,[0,.013,.042],[1.108,.922,.819],undefined,20);
  h.ball(ice,[0,.066,.146],[1.057,.931,.877],undefined,22);
  h.ball(snow,[0,.107,.239],[.909,.86,.844],undefined,22);
  for(let i=0;i<14;i++){
    const a=TAU*i/14;
    const tuft=h.child('Mane'+i,[sin(a)*.829,cos(a)*.717,.223]);
    tuft.rotation.z=-a;
    const y=cos(a)>0?.675:.47;
    tuft.plume(i%2?shade:ice,[[0,-.221,-.01,.187],[.042,.122,-.06,.259],
      [.044,y*.769,-.167,.199],[.115,y,-.297,.002]],.818);
    tuft.plume(i%3?snow:ice,[[0,-.154,.284,.108],[-.052,.136,.174,.227],
      [-.061,.312,.123,.141],[-.009,y*.849,-.111,.008]],.695);
    g.animate(({wave:t,hurt,rise,pulse,solo})=>{
      tuft.rotation.order='ZXY';tuft.rotation.x=.075*cos(t+i)+.119*pulse-.124*rise+.154*hurt;
      if(solo&&cos(a)<.25){
        tuft.scale.set(.893,.748,.86);
        tuft.position.x*=.91;
      }
    });
  }
  for(const s of signs){
    const ear=h.child('Ear'+tag(s),[.74*s,.732,.058]);
    ear.rotation.z=-s*.427;
    ear.ball(denim,[0,0,0],[.346,.394,.229]);
    ear.ball(snow,[0,.059,.087],[.332,.358,.209]);
    ear.ball(indigo,[0,.081,.232],[.231,.244,.109]);
    ear.cut(orchid,[0,.11,.336],star(4,.163,.076),.023);
    g.animate(({wave:t,attack,hurt})=>{ear.rotation.z+=s*(.068*sin(2*t)+.165*attack+.298*hurt);});
    h.ball(denim,[s*.466,.105,.889],[.384,.24,.186],[-.263,s*.358,s*.391]);
    const eye=h.child('WinterEye'+tag(s),[s*.438,.086,1.014]);
    eye.rotation.set(-.16,s*.331,s*.376);
    eye.ball(deep,[0,0,.022],[.257,.168,.099]);
    eye.ball(frost,[-.026*s,0,.096],[.179,.135,.057]);
    eye.ball(indigo,[-.026*s,.011,.139],[.072,.122,.026]);
    eye.ball(snow,[-.06*s,.072,.168],.04);
    g.blink(eye);
    h.plume(snow,[[.079*s,.235,1.129,.067],[s*.416,.364,1.062,.139],
      [s*.75,.449,.772,.161],[s*.957,.568,.573,.007]],.754);
    h.ball(ice,[.617*s,-.22,.826],[.367,.244,.141],[0,s*.446,-s*.27]);
    h.ball(snow,[.263*s,-.247,1.047],[.341,.243,.264]);
    h.plume(0xfff3da,[[s*.428,-.294,1.182,.092],[s*.504,-.51,1.186,.075],
      [s*.445,-.83,1.047,.004]],.929);
    for(let j=0;j<3;j++)h.ball(denim,[s*(.176+j*.094),-.265+.063*(j%2),1.301-.011*j],.021);
    icicle(h,[s*.36,.706,.461],.154,.711,orchid,s*.473);
  }
  h.ball(deep,[0,-.406,.919],[.494,.217,.273]);
  h.ball(deep,[0,-.106,1.245],[.273,.189,.113]);
  h.ball(0x6387c4,[0,-.055,1.326],[.162,.056,.046]);
  const chin=h.child('Frostbite',[0,-.491,.796]);
  chin.ball(denim,[0,-.063,.103],[.451,.185,.287]);
  chin.ball(ice,[0,-.097,.161],[.44,.146,.251]);
  for(const s of signs)chin.rod(snow,[s*.119,-.009,.31],[s*.112,.092,.335],.079,.012,7);
  g.animate(({wave:t,rise,strike,pulse})=>{chin.rotation.x=.117+.068*cos(t)+.257*rise+.449*strike+.248*pulse;});
  h.jewel(indigo,[0,.658,.856],[.262,.395,.143]);
  h.jewel(cyan,[0,.658,.909],[.204,.309,.117]);
  h.cut(snow,[0,.667,1.021],star(4,.173,.064),.032);
  icicle(h,[0,.812,.426],.217,.853,cyan);
}
function spine(g){
  const o=g.body;
  o.ball(denim,[0,.106,-.495],[1.149,1.004,1.452],undefined,22);
  o.ball(shade,[0,.359,-.341],[1.211,.927,1.331],undefined,22);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    const lock=o.child('Coat'+j,[sin(a),.116,cos(a)*1.327-.485]);
    lock.rotation.y=a;
    lock.plume(j%2?ice:shade,[[0,.577,-.126,.214],[0,.213,.014,.346],
      [-.051,-.287,.125,.307],[.123,-.668,.132,.005]],.543);
    lock.plume(j%2?snow:ice,[[0,.419,.095,.213],[.019,.011,.213,.211],[-.055,-.29,.333,.01]],.542);
  }
  icicle(o,[0,.621,-.921],.517,2.187,denim);
  for(const s of signs){
    icicle(o,[s*.57,.688,-.997],.288,1.604,orchid,s*.39);
    icicle(o,[s*.886,.535,-.447],.22,1.239,cyan,s*.537);
    icicle(o,[s*.481,.52,-1.512],.225,1.085,cyan,s*.51);
    for(let j=0;j<2;j++){
      const z=j?-1.267:.733;
      const foot=g.step(s,j,[s*.782,1.423,z*.707],[s*.995,.789,z-.108],[s*1.108,.255,z],.322);
      foot.ball(denim,[0,.059,-.023],[.423,.31,.497]);
      foot.ball(snow,[0,.142,.109],[.409,.302,.478]);
      for(let k=-1;k<=1;k++){
        const x=.228*k;
        foot.ball(ice,[x,-.019,.339],[.178,.202,.255]);
        foot.rod(deep,[x,-.067,.458],[x,-.136,.714-.052*k*k],.104,.003,7);
      }
      const leg=g.legs.at(-1);
      leg.shin.rod(ice,[0,.125,0],[0,.653,0],.349,.431);
      leg.shin.jewel(indigo,[0,.434,.397],[.197,.311,.114]);
      leg.shin.jewel(frost,[0,.428,.462],[.128,.189,.085]);
    }
  }
  const tuft=o.child('Pom',[0,.159,-1.792]);
  tuft.ball(ice,[0,0,-.149],[.354,.336,.343]);
  tuft.ball(snow,[0,.089,-.208],[.312,.309,.318]);
  tuft.cut(indigo,[0,.076,-.514],star(5,.157,.089),.052);
  g.animate(({wave:t,walk})=>{tuft.rotation.y=(.69+.215*walk)*sin(t);});
}
function keys(g){
  for(const s of signs){
    const stand=g.stage.child('Stand'+tag(s),[0,.14,0]);
    stand.pipe(indigo,[[s*1.856,.562,-1.208],[s*2.266,.454,.062],[s*2.224,.429,2.267],
      [s*1.489,.622,2.538]],.168,10,22);
    stand.pipe(cyan,[[s*2,.562,-1.208],[s*2.412,.454,.062],[s*2.378,.429,2.267],
      [s*1.599,.578,2.538]],.061,9,20);
    for(let j=0;j<5;j++){
      const x=1.919+.174*j-.018*j*j,z=-1.182+j*.704,h=3.144-j*.391;
      const pipe=g.stage.child('Resonator'+tag(s)+j,[x*s,.6,z]);
      pipe.rod(denim,[0,0,0],[0,h,0],.217,.106,9);
      pipe.rod(ice,[0,.31,0],[0,h-.131,0],.218,.142,8);
      pipe.rod(indigo,[0,h-.421,0],[0,h,0],.148,.252,10);
      pipe.rod(deep,[0,h-.021,0],[0,h+.023,0],.218,.214);
      pipe.ring(frost,[0,h,0],.23,.039,horizontal,15);
      pipe.ring(orchid,[0,h-.313,0],.191,.047,horizontal,14);
      pipe.rod(indigo,[0,0,0],[0,.347,0],.269,.24,10);
      pipe.ring(glow,[0,.247,0],.25,.027,horizontal,15);
      pipe.jewel(j%2?cyan:orchid,[0,h-.599,.167],[.116,.204,.086]);
      g.animate(({wave:t,attack})=>{pipe.scale.y=.96+.093*sin(t+s*1.26+j)+.046*attack;});
    }
    const manual=g.stage.child('Keys'+tag(s),[s*1.147,.87,2.639]);
    manual.rotation.set(.195,-s*.165,0);
    manual.box(deep,[0,-.086,0],[1.978,.279,.991],[0,0,0],.089);
    manual.box(orchid,[0,-.092,.039],[2.012,.075,1.019],[0,0,0],.051);
    manual.box(denim,[0,.034,-.431],[1.964,.211,.174]);
    for(const side of signs){
      const x=.921*side;
      manual.box(ice,[x,.124,.007],[.137,.197,.884],[0,0,0],.107);
      icicle(manual,[x,.124,-.399],.104,.457,orchid,.111*side);
    }
    const notes=[],digits=[];
    for(let j=-4;j<=4;j++){
      const p=Math.abs(j)<=1?manual.child('Triad'+tag(s)+(j+1)):manual;
      if(p!==manual)notes.push(p);
      p.box(snow,[j*.186,.086,.04],[.181,.104,.747],[0,0,0],.064);
      p.box(Math.abs(j)<=1?glow:frost,[j*.186,.084,.417],[.122,.033,.013]);
      if(j===-4||j===-3||j===2||j===3)manual.box(deep,[j*.186+.093,.169,-.182],[.103,.128,.318],[0,0,0],.064);
      manual.jewel(j%2?ice:indigo,[j*.18,-.103,.561],[.059,.075,.046]);
    }
    const anchor=[1.386*s,1.319,.429];
    const paw=g.reach(manual,s,anchor,.226,
      ({wave:t})=>[s*1.775,1.659+.085*sin(t+s),1.415],[0,.342,-.184]);
    paw.ball(shade,[0,.224,-.161],[.296,.205,.301]);
    paw.ball(snow,[0,.233,-.121],[.261,.216,.293]);
    for(let j=-1;j<=1;j++){
      const digit=paw.child('Finger'+tag(s)+(j+1));
      digit.ball(ice,[j*.186,.122,.096],[.091,.118,.181]);
      digit.rod(denim,[j*.186,.107,.211],[j*.186,.019,.31],.066,.016,8);
      digits.push(digit);
    }
    paw.jewel(orchid,[0,.411,-.141],[.129,.061,.153]);
    g.animate(({wave:t,attack})=>{
      const lift=.016*(1-s*cos(t));
      for(let j=0;j<3;j++){
        const phrase=.048*Math.pow(Math.max(0,s*cos(t+(j-1)*.733)),3);
        const press=phrase+(j===1?.011*attack:0);
        notes[j].position.y=-press;
        digits[j].position.y=-press-lift;
      }
      paw.position.set(0,.138+lift,.034);
      manual.position.y+=.035*attack;
    });
  }
}
export function nivor(){
  const g=new Dancer(5,[0,.712,.716],kit);
  spine(g);mane(g);keys(g);
  g.animate(({wave:t,rise,strike})=>{
    g.face.position.z+=.35*strike;
    g.face.rotation.x+=.142*strike-.14*rise;
    g.body.position.y+=.056*sin(2*t)*rise;
  });
  return g.build();
}
