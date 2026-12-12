import * as T from 'three';
import { Dancer } from './motion.js';
import { PI,TAU,signs,tag,neon,metal,ink,cream,snow,star,horizontal,polar } from './shapes.js';
const {sin,cos}=Math;
const plum=0x532248,pod=0xa61443,rose=0xf32c59,pollen=0xffbf4a,tangerine=0xff661f;
const leaf=0x148151,teal=0x184c4e,sap=0x7ac933,lime=0xd6ff58,acid=neon(0xd2ff63);
const kit={dark:teal,mid:leaf,edge:sap,glow:0xf8ff3d};
function frond(g,base,end,w,color,vein=sap){
  const [x,y,z]=base,[a,b,c]=end;
  const mid=[(x+a)*.50,(y+b)*.5+.168,(z+c)*.5];
  g.plume(color,[[...base,w*.16],[...mid,w],[...end,.001]],.39,[0,0,1],8,8);
  g.pipe(vein,[base,[mid[0],mid[1],mid[2]+w*.38],end],w*.063,6,6);
}
function bloom(g){
  const head=g.face;
  for(const s of signs){
    const half=s>0?head:head.child('Jaws',[0,-.281,-.171]);
    const center=s>0?[0,.054,.484]:[0,0,.621];
    const [x,y,z]=center;
    const shell=new T.SphereGeometry(1,28,9,0,TAU,s>0?0:PI*.5,PI*.5);
    half.emit(shell,s>0?rose:pod,center,[0,0,0],[1.094,s>0?.939:.606,.981]);
    half.rod(plum,[x,y-.01*s,z],[x,y+.15*s,z],.963,.948,26);
    half.ball(ink,[0,y,.423],[.83,.239,.704],undefined,20);
    half.ring(s>0?tangerine:rose,[0,y,z],1.009,.126,horizontal,32);
    half.ring(pollen,[0,y+.03*s,z],1.036,.074,horizontal);
    for(let j=-6;j<=6;j++){
      const a=(j+(s<0?.5:0))*.212;
      const r=s<0?.856:.972;
      const len=j%3===0?.275:.181;
      half.rod(cream,[sin(a)*r,y,cos(a)*r+z],[sin(a)*(r-.059),y-len*s,cos(a)*(r-.059)+z],.105,.014,7);
    }
    if(s<0){
      half.ball(0xff6c8f,[0,.055,.979],[.413,.128,.386]);
      half.plume(leaf,[[0,-.295,.69,.269],[0,-.512,.74,.241],[0,-.752,.652,.019]],.57);
      g.animate(({wave:t,rise,strike,attack,hurt})=>{
        half.rotation.x=.092+.072*sin(2*t)+.262*attack+.38*rise-.114*strike+.177*hurt;
        half.position.y+=.08*strike-.074*attack;
      });
    }
  }
  for(const s of signs){
    const eye=head.child('Pupil'+tag(s),[s*.488,.537,1.163]);
    eye.rotation.set(-.274,s*.306,s*.402);
    eye.ball(plum,[0,0,0],[.342,.339,.174]);
    eye.ball(acid,[0,-.039,.074],[.247,.261,.126]);
    eye.ball(ink,[0,-.031,.195],[.087,.195,.051]);
    eye.ball(snow,[-.064,.057,.247],.044);
    g.blink(eye);
    head.plume(pod,[[s*.113,.597,1.337,.095],[s*.497,.798,1.241,.136],
      [s*.896,1.002,.957,.018]],.77);
    for(let j=0;j<3;j++){
      head.ball(cream,[s*(.897+.064*(j%2)),.22+.057*j,.985-j*.173],[.068,.086,.044],[0,s*1.207,0]);
      head.ball(0xff9a99,[s*(.172+.247*j),.912-.044*j,.714-j*.132],[.101,.057,.129]);
    }
    const bud=head.child('Sprout'+tag(s),[s*.343,.863,.343]);
    bud.plume(leaf,[[0,0,0,.051],[s*.263,.346,-.137,.065],[s*.432,.375,-.256,.038]]);
    bud.ball(pollen,[s*.453,.397,-.254],.14);
    bud.ball(acid,[s*.443,.432,-.167],.073);
    g.animate(({wave:t,walk,attack})=>{bud.rotation.set(.176*sin(t)+.22*walk,0,s*(.207*sin(2*t)+.243*attack));});
  }
  // The outer leaves move behind the jaw, independent of the lip hinge.
  for(let j=0;j<11;j++){
    const a=TAU*j/11;
    const petal=head.child('Petal'+j,[.489*sin(a),.168+.37*cos(a),-.255]);
    petal.rotation.z=-a;
    petal.plume(j%2?leaf:sap,[[0,0,0,.132],[0,.571,-.175,.343],
      [0,.952,-.363,.26],[0,1.226,-.165,.013]],.512);
    petal.plume(j%2?sap:lime,[[0,.112,.009,.023],[0,.572,-.008,.136],[0,1.112,-.148,.016]],.442);
    g.animate(({wave:t,rise,strike,pulse,solo})=>{
      petal.rotation.order='ZXY';
      petal.rotation.x=.064*sin(2*t+j*1.141)+.155*pulse-.315*rise+.19*strike;
      if(solo)petal.position.z-=.275;
    });
  }
}
function stalk(g){
  const body=g.body;
  body.ball(teal,[0,.021,-.394],[1.033,.812,1.195]);
  for(let j=0;j<10;j++){
    const a=TAU*j/10;
    const flank=body.child('Husk'+j,[.672*sin(a),-.093,.986*cos(a)-.404]);
    flank.rotation.y=a;
    flank.ball(j%2?leaf:0x267744,[0,0,0],[.411,.719,.369]);
    flank.plume(j%2?0x349849:sap,[[0,-.539,.142,.067],[0,-.063,.382,.21],[0,.473,.296,.064],[0,.726,.412,.001]],.496);
    flank.ball(pollen,[0,-.049,.483],.072);
  }
  const tail=body.child('Bud',[0,.161,-1.297]);
  tail.plume(leaf,[[0,0,0,.205],[0,.787,-.394,.117],[0,1.331,-.153,.106],[0,1.397,.168,.045]]);
  tail.ball(pod,[0,1.414,.318],[.375,.401,.391]);
  tail.ring(pollen,[0,1.456,.301],.374,.051,horizontal);
  tail.cut(acid,[0,1.423,-.078],star(5,.217,.099),.072);
  for(const s of signs){
    frond(tail,[0,.793,-.333],[s*.843,1.27,-.537],.242,sap,lime);
    frond(tail,[0,.554,-.401],[s*.711,.741,-.721],.159,leaf);
  }
  g.animate(({wave:t,walk,strike})=>{tail.rotation.set(.153*cos(t)+.11*walk-.229*strike,0,.289*sin(t));});
  for(const s of signs)for(let j=0;j<2;j++){
    const z=j?-1.063:.519;
    const root=g.step(s,j,[s*.764,1.394,z*.78],[s*1.22,.812,z-.178],[s*1.202,.24,z+.074],.259);
    root.ball(teal,[0,.04,-.02],[.381,.278,.438]);
    root.ball(leaf,[0,.094,.102],[.392,.273,.401]);
    for(let k=-1;k<=1;k++){
      root.ball(sap,[k*.211,-.056,.29],[.144,.159,.251]);
      root.rod(cream,[k*.196,-.041,.42],[k*.227,-.154,.608],.108,.008,7);
    }
    frond(root,[.125*s,.15,.035],[s*.587,.473,-.058],.152,sap,lime);
  }
}
function drums(g){
  for(const s of signs){
    const drum=g.stage.child('BloomTom'+tag(s));
    drum.rod(teal,[0,-.679,0],[0,-.009,0],.449,.713,20);
    drum.rod(plum,[0,-.622,0],[0,-.081,0],.468,.703,20);
    drum.rod(cream,[0,-.09,0],[0,0,0],.657,.669,30);
    drum.ring(pollen,[0,-.056,0],.683,.066,horizontal);
    drum.ring(pod,[0,-.529,0],.522,.043,horizontal);
    drum.ring(sap,[0,-.649,0],.482,.059,horizontal);
    drum.ring(rose,[0,-.009,0],.497,.022,horizontal);
    for(let j=0;j<12;j++){
      const a=TAU*j/12;
      const petal=drum.child('Rind'+tag(s)+j);
      petal.rotation.y=a;
      petal.plume(j%2?rose:tangerine,[[0,-.54,.476,.058],[0,-.339,.632,.182],[0,-.09,.713,.025]],.481);
      petal.jewel(j%2?acid:pollen,[0,-.274,.729],[.078,.146,.062],[-.24,0,0]);
    }
    const shoulder=[1.297*s,1.417,.283];
    g.stage.rod(leaf,[s*.694,1.481,-.102],shoulder,.248,.15);
    const hand=g.reach(drum,s,shoulder,.186,
      ({wave:t})=>[s*(1.879+.052*sin(t)),1.684+.095*s*cos(t),1.234],[0,.256,-.207]);
    hand.ball(teal,[0,.187,-.143],[.22,.161,.232]);
    hand.ball(leaf,[0,.165,-.056],[.257,.142,.264]);
    for(let j=-1;j<=1;j++){
      const z=.22-.051*j*j;
      hand.pipe(leaf,[[.118*j,.183,-.043],[j*.153,.184,.081],[.164*j,.088,z]],.087,8,7);
      hand.ball(lime,[.164*j,.088,z],[.088,.084,.089]);
    }
    hand.jewel(pollen,[0,.311,-.086],[.094,.064,.119]);
    g.animate(({solo,wave:t,attack})=>{
      if(!solo)return;
      const phase=t+(s>0?PI:0),press=Math.pow(Math.max(0,cos(phase)),4);
      drum.position.set(s*1.319,1.113-.082*press+.028*attack,2.329);
      drum.rotation.set(.135,-s*.118,-s*.065);
      // Pivot at the leading fingertip. The wrist lifts without the pads
      // travelling through the drum skin.
      const a=.305*(1-press);
      hand.rotation.x=a;
      hand.position.set(.078*sin(phase),.22*sin(a)+.088*(1-cos(a)),.22*(1-cos(a))-.088*sin(a));
    });
  }
}
export function briarok(){
  const g=new Dancer(3,[0,.639,.494],kit);
  stalk(g);bloom(g);drums(g);
  g.animate(({rise,strike})=>{
    g.face.position.z+=.503*strike-.133*rise;
    g.face.position.y+=.128*rise-.161*strike;
  });
  return g.build();
}
