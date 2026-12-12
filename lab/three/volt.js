import { Dancer } from './motion.js';
import { PI,TAU,signs,tag,neon,metal,ink,snow,star,horizontal } from './shapes.js';
import { speaker } from './costume.js';
const {sin,cos}=Math;
const steel=0x404978,rubber=0x16203f,plum=0x543e91,lemon=0xffbd1c,mustard=0xd05a16;
const buffer=0x0bcdd7,hot=neon(0xff57ce),cool=neon(0x66ffff),lit=neon(0xffff79);
const kit={dark:rubber,mid:steel,edge:lemon,glow:0x43fafa};
const thunder=[[.033,.522],[-.25,-.009],[-.076,-.016],[-.155,-.47],[.244,.085],[.089,.085],[.257,.519]];
function bot(g){
  const o=g.body;
  o.ball(rubber,[0,.043,-.362],[1.078,.801,1.229],undefined,20);
  o.ball(lemon,[0,.189,-.526],[1.008,.74,1.038],undefined,20);
  o.ring(mustard,[0,-.009,-.441],1.047,.074,horizontal);
  o.ball(steel,[0,-.232,-.486],[1.005,.397,1.132]);
  o.ring(buffer,[0,-.414,-.466],.88,.048,horizontal);
  const woofer=o.child('Reverb',[0,.039,-1.483]);
  woofer.rotation.y=PI;
  speaker(woofer,[0,0,0],.581,kit);
  o.pipe(ink,[[-.44,.67,-.891],[-.612,.825,-1.416],[-.218,.618,-1.78],[.431,.505,-1.733],[.672,.246,-1.094]],.068,9,20);
  g.animate(({attack,pulse,rise})=>{
    woofer.scale.z=1+.468*attack+.112*rise;
    woofer.position.z-=.062*pulse;
  });
  const face=g.face;
  face.ball(mustard,[0,-.018,-.09],[1.106,.873,.817]);
  face.ball(lemon,[0,.128,.066],[1.113,.87,.851],undefined,24);
  face.ball(steel,[0,-.014,.339],[1.074,.798,.742],undefined,20);
  face.ball(buffer,[0,-.047,.39],[1.036,.75,.747],undefined,20);
  face.ball(ink,[0,-.067,.435],[1.013,.725,.738],undefined,24);
  for(const s of signs){
    const eye=face.child('FaderEye'+tag(s),[s*.403,.028,1.105]);
    eye.rotation.set(-.061,s*.287,s*.283);
    eye.ball(buffer,[0,-.051,0],[.21,.327,.064]);
    eye.ball(cool,[0,-.023,.02],[.168,.288,.079]);
    eye.box(ink,[-s*.011,.021,.104],[.25,.041,.026]);
    eye.ball(snow,[-s*.049,.161,.105],.048);
    g.blink(eye);
    for(let j=0;j<3;j++){
      face.box(hot,[s*(.559+j*.071),-.289+.039*j,.991-j*.041],[.046,.092,.043],[0,s*.429,-.247*s],.216);
    }
    face.pipe(rubber,[[s*.896,-.082,.537],[s*.846,.328,.742],[s*.621,.478,.894],[s*.15,.29,1.072]],.084,10);
    face.pipe(lemon,[[s*.846,.395,.742],[s*.63,.551,.894],[s*.122,.338,1.071]],.052,10);
    face.cut(mustard,[s*.699,.799,.074],[[-s*.25,-.271],[s*.216,.446],[s*.357,-.407]],.278,[0,0,s*.217],.026);
    face.cut(lemon,[s*.699,.818,.236],[[-s*.217,-.277],[s*.216,.437],[s*.339,-.397]],.091,[0,0,s*.217],.016);
    face.cut(rubber,[s*.699,.838,.301],[[-s*.146,-.191],[s*.2,.253],[s*.237,-.222]],.067,[0,0,s*.217],.007);
    const can=face.child('Headphone'+tag(s),[s*1.054,.255,-.004]);
    can.rotation.y=s*PI*.5;
    can.rod(ink,[0,0,-.18],[0,0,.097],.495,.519,20);
    can.rod(plum,[0,0,.106],[0,0,.267],.548,.463,22);
    can.ring(lemon,[0,0,.254],.449,.056);
    can.rod(steel,[0,0,.262],[0,0,.303],.392,.377,22);
    can.ring(hot,[0,0,.31],.32,.027);
    can.cut(lit,[0,0,.329],thunder.map(([x,y])=>[x*.45,y*.47]),.038);
    const aerial=face.child('Tesla'+tag(s),[s*.445,.726,-.142]);
    aerial.rod(ink,[0,0,0],[s*.042,.596,0],.069,.042);
    aerial.rod(metal(lemon),[0,.102,0],[s*.029,.263,0],.135,.102);
    aerial.ball(rubber,[s*.045,.664,0],.134);
    aerial.ball(cool,[s*.047,.712,0],.1);
    g.animate(({attack,wave:t,walk,hurt})=>{
      can.scale.setScalar(1+.071*attack);
      aerial.rotation.z=s*(-.156+.114*sin(t+s)+.113*walk+.156*hurt);
    });
  }
  face.pipe(rubber,[[-1.119,.119,-.096],[-.92,.839,-.362],[0,1.091,-.451],
    [.927,.832,-.362],[1.119,.119,-.096]],.091,10,22);
  for(let j=-4;j<=4;j++){
    const bar=face.child('EQ'+(j+4),[j*.075,-.326+.011*j*j,1.145-j*j*.0018]);
    bar.box(j%2?lit:cool,[0,0,0],[.055,.083,.037],[0,j*.042,0],.195);
    g.animate(({wave:t,attack,strike})=>{
      bar.scale.y=1+.392*sin(j*.94+t*4)+.786*attack+.586*strike;
    });
  }
  // A continuous zigzag stays locked to both antenna tips.
  const arc=face.child('Arc');
  const ends=signs.map(s=>face.children.find(o=>o.name==='Tesla'+tag(s)));
  const nodes=Array.from({length:7},(_,i)=>{
    const section=arc.child('Spark'+i);
    section.rod(i%2?cool:lit,[0,0,0],[0,1,0],.015);
    return section;
  });
  g.animate(({wave:t,attack})=>{
    const a=ends[0],b=ends[1];
    const at=(o,s)=>[o.position.x+s*.047*cos(o.rotation.z)-.712*sin(o.rotation.z),
      o.position.y+s*.047*sin(o.rotation.z)+.712*cos(o.rotation.z)];
    const [x,y]=at(a,-1),[xx,yy]=at(b,1);
    let prev=y;
    for(const [i,n] of nodes.entries()){
      const h=i===6?yy:y+(yy-y)*(i+1)/7+(i%2?-1:1)*(.081+.038*sin(t*8+i)+.063*attack);
      n.position.set(x+(xx-x)*i/7,prev,-.142);
      n.rotation.z=-Math.atan2((xx-x)/7,h-prev);
      n.scale.y=Math.hypot((xx-x)/7,h-prev);prev=h;
    }
  });
}
function feet(g){
  for(const s of signs)for(let j=0;j<3;j++){
    const z=1.098-j*1.399;
    const foot=g.step(s,j,[s*.826,1.332,z*.47-.054],[s*(2.074-.456*Math.abs(j-1)),1.584,z],
      [s*(2.277-.431*Math.abs(j-1)),.231,z+.059*(1-j)],.162);
    foot.ball(rubber,[0,.031,.04],[.278,.253,.353]);
    foot.box(lemon,[0,-.009,.015],[.508,.236,.586],[0,0,0],.222);
    foot.box(ink,[0,-.122,.031],[.456,.206,.569],[0,0,0],.246);
    foot.box(cool,[0,-.029,.306],[.259,.071,.065],[0,0,0],.15);
    const k=g.legs.at(-1).shin;
    k.rod(lemon,[0,.114,0],[0,.451,0],.217,.168);
    k.rod(ink,[0,.296,0],[0,.349,0],.201,.204);
    k.rod(rubber,[0,.429,0],[0,.862,0],.147,.104);
    k.box(buffer,[0,.561,.121],[.153,.288,.046],[0,0,0],.127);
  }
}
function decks(g){
  const half=1.067;
  for(const s of signs){
    const table=g.stage.child('Console'+tag(s),[s*half,.936,2.387]);
    table.rotation.x=.225;
    table.box(ink,[0,-.09,0],[1.684,.363,1.718],[0,0,0],.093);
    table.box(steel,[0,.009,0],[1.638,.192,1.686],[0,0,0],.079);
    table.box(lemon,[0,-.109,0],[1.705,.057,1.739],[0,0,0],.048);
    table.rod(rubber,[0,.07,0],[0,.139,0],.67,.686,28);
    table.ring(s>0?hot:cool,[0,.151,0],.652,.031,horizontal,40);
    for(let j=0;j<3;j++){
      table.box([lemon,cool,hot][j],[s*.721,.113,-.461+j*.189],[.117,.071,.143],[0,0,0],.166);
      table.box(rubber,[-s*.476+j*.226,.096,.735],[.173,.131,.096]);
    }
    for(let j=-4;j<=4;j++){
      table.box(j%2?hot:cool,[j*.163,-.045,.858],[.096,.043,.021]);
    }
    const vinyl=table.child('Vinyl'+tag(s),[0,.153,0]);
    vinyl.rod(ink,[0,0,0],[0,.04,0],.584,.594,44);
    for(let j=0;j<4;j++)vinyl.ring(j%2?steel:plum,[0,.04,0],.31+.067*j,.006,horizontal,36);
    vinyl.rod(s<0?lemon:buffer,[0,.03,0],[0,.057,0],.212,.211,20);
    vinyl.rod(ink,[0,.057,0],[0,.079,0],.064);
    for(let j=0;j<3;j++)vinyl.ring(j===1?hot:cool,[0,.043,0],.561,.015,[PI/2,0,j*TAU/3],14,1.27);
    const hand=g.reach(table,s,[s*1.043,1.234,.47],.131,
      ({wave:t})=>[s*(1.843+.064*sin(t)),1.739+.05*sin(t+s),1.217],[0,.228,-.137]);
    hand.box(lemon,[0,.138,-.076],[.358,.184,.28],[.28,0,0],.258);
    hand.box(ink,[0,.209,-.071],[.274,.095,.216],[.22,0,0],.236);
    hand.box(cool,[0,.264,-.084],[.128,.027,.077],[.22,0,0]);
    for(let j=-1;j<=1;j++){
      hand.rod(steel,[j*.101,.145,.004],[j*.109,.061,.127],.05,.056,8);
      hand.ball(snow,[j*.109,.061,.127],[.047,.054,.051]);
    }
    g.animate(({solo,wave:t,attack})=>{
      if(!solo)return;
      vinyl.rotation.y=s*(t+.523*sin(2*t+s));
      const a=.694*sin(2*t+s)+.206*cos(4*t);
      hand.position.set(s*.347*cos(a),.193,.347*sin(a));
      hand.rotation.set(0,-s*a,0);
      table.position.y+=.041*attack;
    });
  }
  const mixer=g.stage.child('Faders',[0,.936,2.387]);
  mixer.rotation.x=.225;
  mixer.box(plum,[0,-.071,0],[.592,.312,1.643],[0,0,0],.099);
  mixer.box(rubber,[0,.044,.007],[.407,.136,1.614],[0,0,0],.059);
  for(const s of signs){
    for(let j=0;j<3;j++)mixer.box(j===1?hot:cool,[s*.084,.127,.275+j*.149],[.123,.041,.123]);
    mixer.rod(steel,[s*.093,.068,-.513],[s*.093,.171,-.513],.069);
    mixer.box(snow,[s*.088,.111,-.047],[.04,.017,.577]);
    mixer.box(lemon,[s*.088,.161,-.074*s],[.109,.079,.115]);
  }
}
export function fulgra(){
  const g=new Dancer(4,[0,.567,.445],kit);
  bot(g);feet(g);decks(g);
  g.animate(({t,rise,strike})=>{
    g.face.rotation.z+=.356*rise-.293*strike;
    g.body.position.z+=.332*strike;
    g.body.rotation.y+=.341*rise;
  });
  return g.build();
}
