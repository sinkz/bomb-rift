import { Dancer } from './motion.js';
import { PI,TAU,signs,tag,neon,metal,ink,midnight,snow,star,horizontal,polar } from './shapes.js';
const {sin,cos,sqrt}=Math;
const dark=0x231649,iris=0x664ee1,blue=0x2e2d89,lagoon=0x00adcb,mint=0x67faec;
const candy=0xf746aa,light=neon(0xaffff6),sherbet=neon(0xff7aca),brass=metal(0xffb968);
const kit={dark,mid:iris,edge:mint,glow:0xff88ce};

function crescent(g,center,r,rot,color){
  const edge=[];
  for(let j=-12;j<=12;j++){
    const a=j*PI/15;
    edge.push([-cos(a)*r,sin(a)*r]);
  }
  for(let j=10;j>=-10;j--){
    const a=j/11*1.918;
    edge.push([(.595-.625*cos(a))*r,sin(a)*r*.625]);
  }
  g.cut(color,center,edge,.075,rot,.014);
}
function smile(rig){
  const face=rig.face;
  face.ball(blue,[0,.044,-.047],[.965,.829,.743],undefined,22);
  face.ball(iris,[0,.167,-.105],[.977,.806,.75],undefined,22);
  face.ball(lagoon,[0,-.078,.273],[.947,.713,.598],undefined,22);
  face.ball(mint,[0,-.102,.369],[.894,.648,.567],undefined,24);
  face.ball(ink,[0,-.095,.437],[.844,.605,.571],undefined,24);
  for(const s of signs){
    const eye=face.child('Eyelight'+tag(s),[s*.339,-.133,.966]);
    eye.rotation.set(0,s*.246,s*.251);
    eye.ball(neon(0xff48c3),[0,0,0],[.163,.224,.055]);
    eye.ball(dark,[0,-.008,.032],[.115,.18,.041]);
    eye.cut(light,[0,.023,.076],star(4,.118,.052),.009,[0,0,-.32*s],0);
    eye.ball(snow,[-s*.071,.121,.064],.033);
    eye.cut(candy,[s*.107,.132,.028],[[0,-.074],[s*.135,.113],[-s*.103,.031]],.018,undefined,0);
    rig.blink(eye);
    face.pipe(mint,[[.146*s,.087,.997],[.307*s,.222,.925],[.54*s,.257,.804]],.037,7,8);
    for(let j=0;j<2;j++){
      face.ball(sherbet,[s*(.45+.075*j),-.36+.038*j,.847-.045*j],[.017,.062,.021],[0,0,-.452]);
    }
    face.plume(lagoon,[[s*.057,.614,.32,.25],[s*.373,.649,.53,.288],[s*.73,.424,.547,.221],[s*.916,.02,.442,.01]],.64);
    face.plume(mint,[[s*.098,.758,.49,.126],[s*.454,.783,.551,.099],[s*.804,.442,.657,0]],.64);
    const muff=[s*.932,.013,.131];
    face.ball(blue,muff,[.311,.438,.405]);
    face.rod(brass,[s*1.064,.023,.132],[s*1.208,.023,.132],.366,.329,18);
    face.rod(dark,[s*1.195,.023,.132],[s*1.237,.023,.132],.274);
    face.cut(light,[s*1.249,.023,.132],star(4,.223,.106),.043,[0,s*PI/2,0],0);
    face.rod(brass,[s*.915,-.29,.276],[s*.982,-.613,.269],.027);
    face.jewel(candy,[s*.989,-.614,.269],[.113,.222,.103]);
  }
  face.pipe(snow,[[-.127,-.312,.968],[0,-.354,.965],[.114,-.306,.974]],.02,7,7);
  face.cut(brass,[0,.473,.797],star(4,.289,.114),.084,[0,0,0],.029);
  face.cut(sherbet,[0,.473,.881],star(4,.201,.083),.035,undefined,.006);
  face.ball(blue,[0,.172,-.772],[.511,.469,.107]);
  face.ring(brass,[0,.168,-.832],.392,.045);
  face.cut(mint,[0,.159,-.882],star(5,.26,.139),.04);
  const tiara=face.child('Luna',[0,1.2,-.022]);
  crescent(tiara,[0,.144,0],.568,[0,0,PI*.447],brass);
  tiara.cut(light,[0,.411,.067],star(4,.241,.088),.068,undefined,.02);
  tiara.jewel(candy,[0,-.36,.043],[.17,.257,.143]);
  for(const s of signs)for(let j=0;j<2;j++){
    const a=[s*(.741+.269*j),.067-.238*j,-.153];
    tiara.cut(j?mint:sherbet,a,star(4,j?.092:.135,j?.039:.048),.042,undefined,.002);
  }
  rig.animate(({wave:t,rise,fall})=>{
    tiara.position.y+=.085*sin(t+.3)+.15*rise-.172*fall;
    tiara.rotation.set(.115*sin(t),.29*sin(t+.6),.13*sin(t+.1));
  });
}
function streamers(rig){
  for(const s of signs){
    const base=rig.face.child('TwinTail'+tag(s),[s*.75,.456,-.455]);
    base.ball(blue,[s*.134,0,0],[.483,.505,.483]);
    base.ball(lagoon,[s*.225,.066,-.11],[.428,.471,.417]);
    base.ring(brass,[s*.157,-.038,-.082],.477,.061,[0,s*.86,0]);
    base.cut(sherbet,[s*.396,.139,.268],star(5,.181,.086),.082,[0,s*.5,0]);
    for(let j=0;j<3;j++){
      const strand=base.child('Ribbon'+tag(s)+j,[s*.198,-.091,-.16]);
      const depth=-j*.26;
      strand.plume([blue,lagoon,iris][j],[
        [s*.041,0,0,.26],[s*(.43-j*.144),-.362,depth,.277],
        [s*(.488-j*.21),-1.042,depth-.23,.321],[s*(.297-j*.223),-1.577+j*.12,depth-.32,.224],
        [s*(.739-j*.256),-2.056+j*.202,depth-.29,.129],[s*(.873-j*.31),-1.813+j*.251,depth-.152,0]
      ],.626,[.04,.01,1],10,18);
      strand.plume(j===1?light:j?candy:mint,[
        [s*(.48-j*.144),-.376,depth+.128,.04],[s*(.551-j*.21),-1.032,depth-.046,.088],
        [s*(.386-j*.223),-1.541+j*.113,depth-.208,.042],[s*(.65-j*.259),-2.025+j*.204,depth-.236,0]
      ],.51,[0,0,1],7,12);
      rig.animate(({wave:t,walk,rise,strike,hurt})=>{
        strand.rotation.set(.082*sin(t+.83*j)+.247*strike+.095*walk-.092*rise,
          s*.14*cos(t+.8*j),s*(.089*sin(t+.7*j)+.12*rise+.147*hurt));
      });
    }
  }
}
function skirt(rig){
  const g=rig.body;
  g.ball(blue,[0,.402,0],[.518,.69,.44]);
  g.ball(dark,[0,.198,.126],[.403,.446,.385]);
  g.ring(mint,[0,.814,0],.481,.073,horizontal);
  g.ring(brass,[0,.117,0],.431,.074,horizontal);
  g.cut(candy,[0,.527,.535],star(5,.291,.128),.102);
  g.cut(light,[0,.542,.611],star(5,.171,.078),.044);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    const layer=g.child('Kelp'+j,[sin(a)*.24,.03,cos(a)*.24]);
    layer.rotation.y=a;
    layer.plume(j%2?iris:lagoon,[[0,0,.009,.181],[0,-.388,.41,.292],
      [0,-.726,.631,.316],[0,-1.051+.17*(j%2),.671,.16],[0,-1.183+.167*(j%2),.59,.014]],.49);
    layer.plume(j%2?candy:mint,[[0,-.148,.241,.032],[0,-.473,.645,.107],[0,-.882,.805,.016]],.38);
    layer.jewel(j%2?light:brass,[0,-.818+.158*(j%2),.805],[.086,.142,.074]);
    rig.animate(({wave:t,rise,strike,walk})=>{
      layer.rotation.order='YXZ';
      layer.rotation.x=.066*sin(t+2*a)+.192*strike-.229*rise+.171*walk;
    });
  }
  for(const s of signs){
    const {a,b,hand}=rig.arm(s,[s*.568,.411,.026],[s*.421,-.381,.064],[s*.32,-.318,.307],.164);
    a.ball(mint,[.054*s,.053,0],[.26,.232,.255]);
    hand.ball(snow,[0,-.068,.082],[.171,.164,.165]);
    for(let j=-1;j<2;j++)hand.ball(0xf5bdff,[s*.047+.081*j,-.122,.171],[.055,.096,.08]);
    if(s<0){
      const mic=hand.child('Wand',[-.061,-.138,.216]);
      mic.rod(brass,[0,-.592,0],[0,.749,0],.051);
      mic.ball(lagoon,[0,.67,0],.192);
      mic.ring(brass,[0,.821,0],.262,.042);
      mic.cut(sherbet,[0,.821,.126],star(5,.327,.136),.073);
      mic.cut(light,[0,.821,.203],star(5,.19,.078),.027);
      mic.jewel(mint,[0,-.638,0],[.081,.195,.081]);
      rig.animate(({rise,strike})=>{
        hand.quaternion.copy(a.quaternion).multiply(b.quaternion).invert();
        mic.rotation.set(.195+.565*strike,0,.255+.34*rise);
      });
    }
  }
}
function laserHarp(rig){
  const frame=rig.stage.child('Lyre',[0,1.177,1.503]);
  const rx=1.25,ry=.835;
  const edge=[];
  for(let j=0;j<=24;j++){
    const a=TAU*j/24;
    edge.push([rx*cos(a),ry*sin(a),0]);
  }
  frame.pipe(dark,edge,.119,12,64);
  for(const s of signs){
    frame.pipe(brass,edge.map(([x,y])=>[x,y,.074*s]),.061,9,64);
    frame.pipe(light,edge.map(([x,y])=>[x*.979,y*.955,.121*s]),.019,7,56);
    const mount=[s*1.241,0,0];
    frame.ball(blue,mount,[.256,.281,.197]);
    frame.ring(candy,[s*1.241,0,.197],.181,.037);
    frame.cut(light,[s*1.241,0,.211],star(5,.137,.068),.031);
    frame.plume(iris,[[s*1.224,-.1,0,.1],[s*1.441,.259,0,.207],
      [s*1.509,.727,0,.141],[s*1.266,1.243,0,0]],.52);
    frame.plume(mint,[[s*1.385,.08,.104,.045],[s*1.489,.425,.096,.079],
      [s*1.461,.897,.053,.014]],.726);
    frame.plume(blue,[[s*.751,-.634,0,.055],[s*1.117,-.674,0,.095],
      [s*1.338,-.455,0,.056],[s*1.337,-.152,0,.03]],.668);
    frame.jewel(sherbet,[s*1.231,.952,0],[.062,.205,.06]);
    frame.jewel(light,[s*1.054,.789,0],[.06,.118,.06]);
  }
  for(let j=-7;j<=7;j++){
    const x=j*.145,h=ry*sqrt(1-x*x/(rx*rx));
    frame.rod(j%2?light:sherbet,[x,-h,0],[x,h,0],.011,.011,7);
    for(const s of signs)frame.ball(j%2?candy:mint,[x,h*s,.125],.04);
  }
  const amulet=frame.child('TideStar',[0,-.814,0]);
  amulet.cut(brass,[0,0,.082],star(5,.224,.133),.161);
  amulet.cut(sherbet,[0,0,.185],star(5,.144,.077),.078);
  for(const s of signs){
    const spark=frame.child('Overtone'+tag(s));
    spark.cut(s<0?light:sherbet,[0,0,0],star(4,.107,.031),.024,undefined,.003);
    const hand=rig.reach(frame,s,[s*.634,1.805,.176],.129,
      ({wave:t})=>[s*(1.045+.06*cos(t)),1.34+.075*sin(t+s),.845],[s*.235,-.045,-.228]);
    hand.ball(mint,[s*.226,-.043,-.209],[.112,.131,.118]);
    hand.ball(snow,[s*.152,0,-.142],[.151,.144,.081]);
    for(let j=-1;j<=1;j++){
      const end=[s*.009*j*j,.077*j,-.047-.014*j*j];
      hand.pipe(snow,[[s*.145,j*.061,-.147],[s*.066,j*.075,-.117],end],.033,8,6);
      hand.ball(snow,end,.033);
    }
    hand.pipe(snow,[[s*.19,0,-.166],[s*.138,.118,-.119],[s*.105,.138,-.084]],.039);
    hand.cut(candy,[s*.171,.001,-.069],star(4,.082,.039),.012,undefined,0);
    rig.animate(({solo,t,phrase})=>{
      if(!solo)return;
      hand.position.set(s*.29,.175*sin(t*(s<0?5:7)+s)+.062*sin(t*16),0);
      hand.rotation.x=.157*phrase.stroke*s;
      const u=(phrase.note%2+phrase.progress)*.5;
      spark.position.set(s*.29,hand.position.y*(1-u)+s*.575*u,.047);
      spark.scale.setScalar(.055+.95*sin(PI*u));
      spark.rotation.z=u*PI;
    });
  }
  rig.animate(({solo,t,attack})=>{
    if(!solo)return;
    frame.rotation.set(-.046,.092*cos(2*t),.063*sin(t*4));
    frame.position.y+=.05*sin(4*t);
    amulet.rotation.z=.2*sin(8*t);amulet.scale.setScalar(1+.135*attack);
  });
}
export function nyxara(){
  const g=new Dancer(2,[0,1.29,.028],kit);
  skirt(g);smile(g);streamers(g);laserHarp(g);
  return g.build();
}
