import { Dancer } from './motion.js';
import { V,signs,tag,neon,metal,ink,cream,star } from './shapes.js';
import { boots,gauntlet,speaker } from './costume.js';
const {sin,cos}=Math;
const red=0xbe202c,fire=0xff4b1f,blood=0x751831,carbon=0x211b37,leather=0x39243c;
const amber=0xffad27,gold=metal(0xffc658),cherry=neon(0xff3146),flash=neon(0xffeb76);
const cyan=neon(0x5ffff8),teal=0x0ac3c6;
const kit={dark:carbon,mid:red,edge:amber,glow:0xff5f32};
const bolt=[[.059,.432],[-.263,-.054],[-.034,-.054],[-.136,-.432],[.294,.101],[.056,.101],[.257,.432]];
function boltMark(g,p,c,k=1,rot){
  g.cut(c,p,bolt.map(([x,y])=>[x*k,y*k]),.034,rot,.012);
}
function headstock(g){
  const face=g.face;
  face.ball(blood,[0,.017,-.102],[.956,.779,.844],undefined,20);
  face.ball(red,[0,.062,.152],[.871,.745,.728],undefined,20);
  face.ball(ink,[0,-.331,.574],[.638,.391,.433]);
  const jaw=face.child('Howl',[0,-.479,.466]);
  jaw.ball(blood,[0,-.013,.131],[.619,.267,.394]);
  jaw.ball(ink,[0,.088,.228],[.563,.182,.357]);
  for(let j=-2;j<=2;j++){
    jaw.rod(cream,[j*.168,-.049,.499-.018*j*j],[j*.164,.113+.026*(j%2),.551-.02*j*j],.08,.012,7);
  }
  g.animate(({wave:t,strike,rise,attack,hurt})=>{
    jaw.rotation.x=.048+.051*sin(t*2)+.39*strike+.18*rise+.283*attack+.148*hurt;
    jaw.position.y-=.053*strike+.045*attack;
  });
  for(const s of signs){
    face.ball(fire,[.488*s,-.217,.552],[.26,.235,.274]);
    face.ball(red,[s*.226,-.248,.773],[.345,.244,.333]);
    face.ball(carbon,[s*.22,-.206,1.056],[.107,.086,.073],[.273,0,-s*.29]);
    face.plume(cream,[[s*.414,-.483,.756,.109],[s*.54,-.374,.927,.074],
      [s*.53,-.175,.953,.007]],.951);
    face.plume(blood,[[s*.615,-.038,.121,.24],[s*.959,-.044,.071,.178],
      [s*1.277,.091,-.09,.002]],.727);
    face.plume(red,[[s*.671,-.031,.272,.162],[s*.967,-.045,.171,.094],
      [s*1.184,.004,.044,.009]],.576);
    face.ring(gold,[s*1.023,-.194,.085],.105,.037);
    const horn=face.child('Ram'+tag(s),[s*.699,.195,-.059]);
    horn.plume(carbon,[[0,.011,0,.243],[s*.409,.19,-.145,.313],[s*.65,.494,-.026,.255],
      [s*.589,.794,.199,.175],[s*.383,.911,.478,.113],[s*.21,.833,.71,.003]],.9,[0,0,1],13,18);
    horn.plume(amber,[[s*.614,.768,.172,.192],[s*.44,.89,.433,.137],[s*.211,.832,.725,.002]],.937);
    horn.rod(gold,[s*.32,.19,-.117],[s*.403,.284,-.098],.342);
    horn.rod(cherry,[s*.527,.349,-.097],[s*.562,.414,-.073],.307);
    const shades=face.child('Shade'+tag(s),[s*.084,.172,.89]);
    shades.rotation.set(-.029,s*.366,.043*s);
    const lens=[[0,.064],[s*.827,.345],[s*.687,-.039],[s*.275,-.246],[0,-.122]];
    shades.cut(gold,[0,0,0],lens,.105,undefined,.025);
    shades.cut(ink,[s*.045,-.002,.054],lens.map(([x,y])=>[.886*x,.838*y]),.071);
    shades.cut(0x572451,[s*.042,.009,.107],[[s*.213,.055],[s*.673,.221],[s*.579,.023],[s*.309,-.079]],.006,undefined,0);
    const eye=shades.child('Ignition'+tag(s),[s*.32,-.026,.124]);
    eye.cut(flash,[0,0,0],[[-s*.227,.051],[s*.283,.135],[s*.134,-.019],[-s*.015,-.083]],.012,undefined,.003);
    g.blink(eye);
    for(let j=0;j<2;j++)shades.box(cyan,[s*(.59+.067*j),.139+j*.019,.128],[.022,.178,.027],[0,0,-.54*s],.093);
    face.rod(carbon,[s*.699,.273,.678],[s*.906,.339,-.237],.085);
    face.plume(blood,[[s*.39,-.26,-.334,.312],[s*.693,-.342,-.698,.276],[s*.809,-.728,-.663,.003]],.68);
  }
  face.ring(gold,[0,-.374,1.104],.149,.041);
  face.box(ink,[0,.18,.947],[.283,.078,.095],[0,0,0],.27);
  const crest=face.child('Inferno',[0,.55,-.061]);
  for(let j=-2;j<=2;j++){
    const h=1.146-.221*Math.abs(j),x=j*.203;
    const tuft=crest.child('Flame'+(j+2),[x,0,-Math.abs(j)*.05]);
    tuft.plume(j%2?red:fire,[[0,-.125,.257,.199],[x*.376,.289,.046,.26],
      [x*.36,h*.65,-.314,.192],[x*.187,h*.886,-.199,.113],[-x*.31,h,-.672,.008]],.872);
    tuft.plume(j%2?amber:flash,[[x*.025,.102,.384,.085],[x*.261,h*.379,.118,.137],
      [x*.298,h*.571,-.089,.091],[x*.311,h*.843,-.043,.004]],.683);
    tuft.plume(blood,[[0,.054,-.539,.253],[x*.215,.405,-.714,.245],
      [x*.051,.259,-1.134,.097],[x*.266,-.199,-1.301,.006]],.53);
    g.animate(({wave:t,walk,rise,attack})=>{
      tuft.scale.y=1+.079*sin(2*t+j)+.115*attack+.164*rise;
      tuft.rotation.set(-.077-.139*walk+.082*cos(t+j),0,.074*sin(t*2+j));
    });
  }
  face.ring(gold,[0,.076,-.901],.317,.054);
  boltMark(face,[0,.049,-.95],amber,.6);
}
function rocker(g){
  const jacket=g.body;
  jacket.ball(blood,[0,.044,0],[.836,.791,.652]);
  jacket.box(ink,[0,.083,-.117],[1.692,1.224,1.256],[0,0,0],.346);
  jacket.box(red,[0,-.406,0],[1.617,.246,1.239],[0,0,0],.242);
  jacket.box(carbon,[0,-.386,.633],[1.511,.194,.108],[0,0,0],.251);
  jacket.box(gold,[0,-.378,.714],[.5,.261,.124],[0,0,0],.125);
  jacket.box(blood,[0,-.378,.753],[.347,.159,.091]);
  jacket.ball(red,[0,.198,.568],[.47,.502,.143]);
  boltMark(jacket,[0,.197,.735],flash,.832);
  jacket.cut(red,[0,.067,-.767],star(5,.527,.27),.09);
  jacket.cut(gold,[0,.067,-.839],star(5,.354,.17),.094);
  for(const s of signs){
    jacket.box(leather,[s*.558,.096,.488],[.487,1.012,.473],[0,0,-s*.295],.181);
    jacket.cut(carbon,[s*.354,.305,.807],[[s*.017,-.438],[s*.467,.087],[s*.324,.13],[s*.535,.373],[-s*.125,.291]],.092);
    for(let j=0;j<3;j++){
      jacket.ball(gold,[s*(.421+j*.1),.117+.129*j,.879],.039);
      jacket.jewel(amber,[s*(.349+j*.128),-.375,.719],[.052,.089,.048]);
    }
    const {a,b}=gauntlet(g,s,.245);
    a.position.set(s*1.085,.382,.012);
    for(let j=-1;j<2;j++){
      const z=j*.235;
      a.rod(gold,[.163*s,.262,z],[.313*s,.524,z],.116,.012,7);
    }
    g.animate(({wave:t,walk,rise,strike,hurt,fall})=>{
      const wind=s<0?rise:strike;
      a.rotation.set(-.056-.652*wind+.31*s*walk*sin(t)-.282*strike,s*.131,
        s*(.2+.051*cos(t)+(s<0?1.19:.46)*wind+.185*fall+.222*hurt));
      b.rotation.x-=.161*wind;
    });
  }
  boots(g,.471);
}
function guitar(g){
  const body=g.stage.child('Phoenix');
  const outline=[[-1.261,.477],[-.592,.334],[-.196,.54],[.226,.312],[.714,.609],
    [.523,.07],[.244,-.251],[.43,-.428],[.122,-.478],[-.247,-.305],[-1.42,-.909],
    [-.902,-.212],[-1.316,-.347],[-1.015,.088]];
  body.cut(ink,[0,0,0],outline,.189,undefined,.038);
  for(const s of signs){
    const contour=scale=>outline.map(([x,y])=>[(x+.363)*scale-.363,y*scale]);
    body.cut(teal,[0,0,.101*s],contour(.946),.036);
    body.cut(carbon,[0,0,.127*s],contour(.861),.028);
    body.cut(fire,[-.445,0,s*.145],star(5,.47,.249),.024);
    body.cut(blood,[-.445,0,s*.164],star(5,.349,.184),.01);
    body.cut(flash,[-.95,-.333,s*.156],[[-.19,-.28],[.195,.146],[-.058,.105],[.049,.287],[.432,.307]],.029,undefined,0);
    body.cut(cyan,[.38,.261,s*.148],[[-.221,-.155],[.209,.206],[.079,-.113]],.026,undefined,0);
    body.rod(gold,[-.75,-.136,s*.162],[-.75,.133,s*.162],.049);
  }
  body.ring(cherry,[-.406,0,-.164],.249,.019);
  boltMark(body,[-.417,.006,-.189],flash,.379);
  body.box(ink,[1.402,0,.03],[2.277,.216,.129],[0,0,0],.083);
  body.box(red,[1.329,0,.101],[2.32,.214,.023]);
  body.box(carbon,[1.311,0,.119],[2.347,.186,.018]);
  body.box(gold,[.013,0,.141],[.109,.276,.046]);
  for(let j=0;j<17;j++){
    const x=.447+.116*j+.00076*j*j;
    body.box(metal(cream),[x,0,.147],[.017,.19,.015]);
    if(j%3===1)body.jewel(cyan,[x-.062,0,.157],[.027,.067,.01]);
  }
  for(let j=-2;j<3;j++){
    const y=j*.038;
    body.rod(j===0?cyan:neon(cream),[-.75,y,.208],[2.574,y,.208],.0075,.0075,6);
  }
  body.cut(red,[2.453,0,.055],[[0,.103],[.392,.315],[.958,.106],[.479,.046],[.601,-.12],
    [.129,-.13],[0,-.1]],.167);
  body.cut(amber,[2.483,0,.163],[[0,.086],[.343,.231],[.737,.093],[.349,.043],[.464,-.078],[.081,-.066]],.033);
  body.cut(ink,[2.739,.067,.191],star(4,.107,.068),.02);
  for(let j=0;j<5;j++){
    const s=j%2?1:-1;
    body.rod(gold,[2.551+j*.081,0,.078],[2.551+j*.081,s*(s>0?.331:.192),.078],.026);
    body.ball(cream,[2.551+j*.081,s*(s>0?.353:.228),.078],.051);
  }
  const pick=g.reach(body,-1,[-1.024,1.752,.206],.226,
    ({wave:t})=>V([-.72,1.111+.03*sin(t),.268]).applyQuaternion(body.quaternion).add(body.position).toArray(),
    [-.256,.183,.456]);
  pick.ball(carbon,[-.21,.159,.427],[.208,.186,.146]);
  for(let j=0;j<3;j++){
    pick.box(red,[-.324+.12*j,.07+.031*j,.503],[.119,.211,.144],[.313,0,-.353],.237);
    pick.jewel(gold,[-.324+.12*j,.092+.03*j,.584],[.046,.071,.019]);
  }
  pick.pipe(carbon,[[-.144,.184,.482],[-.043,.14,.436],[.015,.062,.372]],.07);
  pick.ball(carbon,[.015,.062,.372],.073);
  pick.cut(cyan,[-.061,.047,.312],[[-.167,-.091],[-.143,.106],[.136,-.045]],.018,[0,.569,0],.009);
  pick.rod(gold,[.047,-.027,.231],[.047,.027,.231],.011);
  const fret=g.reach(body,1,[1.023,1.772,.075],.201,
    ({wave:t})=>[1.641+.066*cos(t),1.282+.079*sin(t),.923],[.026,-.049,-.253]);
  fret.ball(carbon,[.02,-.032,-.179],[.223,.176,.123]);
  for(let j=-1;j<=1;j++){
    const x=.123*j,y=.038*j;
    fret.pipe(carbon,[[x,-.041,-.139],[x,-.207,-.019],[x,-.207,.17],
      [x,-.146,.286],[x,y,.277]],.055,9,12);
    fret.ball(red,[x,y,.277],.057);
    fret.box(gold,[x,-.111,.34],[.081,.082,.024],[0,0,0],.15);
  }
  fret.pipe(red,[[.13,-.035,-.139],[.138,.155,-.111],[.087,.198,.031],[.035,.191,.111]],.064);
  fret.ball(amber,[.035,.191,.111],.058);
  for(const s of signs){
    const amp=g.stage.child('Amp'+tag(s),[s*2.067,1.942,-1.239]);
    amp.box(carbon,[0,0,0],[1.021,1.547,.648],[0,0,0],.109);
    amp.box(teal,[0,-.101,.263],[.972,1.268,.149],[0,0,0],.085);
    amp.box(ink,[0,-.102,.323],[.883,1.196,.084]);
    speaker(amp,[0,-.204,.393],.39,kit);
    for(let j=-2;j<=2;j++){
      amp.box(j===1?cyan:cherry,[.136*j,.343,.378],[.089,.129+.051*cos(j),.039]);
      amp.ball(gold,[j*.172,.628,.337],.049);
    }
    amp.box(ink,[0,0,-.306],[.853,1.35,.094]);
    boltMark(amp,[0,0,-.411],cherry,1.162);
    for(let j=-1;j<2;j++)amp.rod(gold,[.322*j,.739,0],[.391*j,1.087-.084*Math.abs(j),0],.139,0,8);
    g.animate(({solo,wave:t,pulse})=>{
      if(!solo)return;
      amp.position.y+=.173*sin(t+s)+.095*pulse;
      amp.rotation.set(0,-s*.331,-s*.254+.077*sin(t));
      amp.scale.setScalar(1+.071*pulse);
    });
  }
  g.animate(({solo,t,attack,phrase})=>{
    if(!solo)return;
    body.position.set(-.577,1.559+.057*sin(8*t),1.54);
    body.rotation.set(-.066,.073*sin(2*t),.294+.072*sin(4*t)+.038*attack);
    pick.position.set(-.357+.063*sin(t*4),.081*phrase.stroke,0);
    fret.position.set(1.663+.277*sin(t*3)+.068*cos(t*8),0,0);
  });
}
export function vulkar(){
  const g=new Dancer(1,[0,1.266,.02],kit);
  rocker(g);headstock(g);guitar(g);
  return g.build();
}
