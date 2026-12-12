import { Dancer } from './motion.js';
import { PI,TAU,signs,tag,neon,metal,ink,cream,snow,star,horizontal,polar } from './shapes.js';
import { boots,gauntlet,speaker } from './costume.js';
const {sin,cos}=Math;
const plum=0x6229a1,berry=0xc6428d,night=0x281648,pink=neon(0xff619c);
const gild=metal(0xffbd3b),sun=0xffd667,fog=0xe7caff,lavender=0x8653d5,sky=neon(0x6effed);
const kit={dark:night,mid:plum,edge:sun,glow:0xff5895};

function cuirass(g){
  const chest=g.body;
  chest.ball(night,[0,-.012,-.053],[1.015,.854,.782]);
  chest.rod(plum,[0,-.536,0],[0,.548,0],1.052,.722,20);
  chest.ring(gild,[0,-.478,0],1.026,.086,horizontal);
  chest.ring(berry,[0,-.321,0],.991,.088,horizontal);
  chest.ring(gild,[0,-.221,0],.968,.042,horizontal);
  for(let j=0;j<12;j++){
    const a=j*TAU/12;
    chest.jewel(sun,[.946*sin(a),-.353,.946*cos(a)],[.092,.117,.086],[0,a,0]);
  }
  chest.ring(night,[0,.147,.839],.488,.088);
  chest.rod(ink,[0,.147,.757],[0,.147,1.027],.469,.42,22);
  chest.ring(gild,[0,.147,1.006],.448,.05);
  chest.ring(pink,[0,.147,1.027],.37,.029);
  const gong=chest.child('HeartBell',[0,.149,1.063]);
  gong.cut(gild,[0,0,0],star(4,.329,.174),.06);
  gong.cut(sky,[0,0,.066],star(4,.246,.119),.043);
  gong.jewel(snow,[0,0,.114],[.071,.108,.039]);
  g.animate(({wave:t,pulse,rise,strike})=>{
    gong.rotation.y=.338*sin(2*t);
    gong.scale.setScalar(1+.219*pulse+.21*rise-.143*strike);
  });
  const back=chest.child('Echo',[0,.077,-.911]);
  back.rotation.y=PI;
  speaker(back,[0,0,0],.487,kit);
  g.animate(({attack,pulse,wave})=>{
    back.scale.z=1+.331*attack+.11*sin(wave);
    back.position.z-=.029*pulse;
  });
  for(const s of signs){
    chest.pipe(berry,[[s*.102,.79,-.299],[s*.678,.66,-.431],[s*.716,.367,-.551],
      [s*.494,.02,-.957],[s*.147,-.461,-.836]],.067,8,9);
    chest.plume(plum,[[s*.49,.777,.268,.207],[s*.769,.441,.544,.251],[s*.924,-.308,.451,.036]],.59);
    chest.jewel(sun,[s*.713,.327,.772],[.116,.247,.068],[0,s*.32,-.16*s]);
  }
  boots(g,.486);
  for(const s of signs){
    const {a,b}=gauntlet(g,s,.264);
    a.cut(night,[s*.013,.183,.46],star(4,.177,.112),.043);
    a.cut(pink,[s*.013,.183,.493],star(4,.119,.067),.027);
    a.position.set(s*1.098,.289,0);
    g.animate(({rise,strike,walk,wave:t,land,hurt,fall})=>{
      a.rotation.set(-.106-.761*rise-.211*strike+.347*walk*s*sin(t)-.24*land,
        s*.075,s*(.19+.048*cos(t)+1.624*rise+.119*strike+.255*hurt+.182*fall));
      b.rotation.x+=.131*rise-.115*strike;
    });
  }
}
function mask(g){
  const head=g.face;
  head.ball(night,[0,0,0],[1.024,.857,.769],undefined,22);
  head.ball(plum,[0,.338,-.052],[1.083,.78,.78],undefined,20);
  head.ball(ink,[0,-.028,.324],[.863,.629,.537],undefined,24);
  head.ball(berry,[0,.485,.139],[1.001,.501,.579]);
  head.box(night,[0,-.354,.736],[.958,.385,.29],[0,0,0],.408);
  head.cut(berry,[0,-.307,.904],[[-.356,.051],[-.17,-.117],[0,-.174],[.18,-.115],[.356,.05],[0,-.022]],.041);
  for(const s of signs){
    const eyebrow=head.child('Fury'+tag(s),[s*.363,.051,.844]);
    eyebrow.rotation.set(0,s*.225,s*.382);
    eyebrow.cut(pink,[0,0,0],[[s*-.28,.062],[-s*.105,-.116],[s*.127,-.161],[s*.307,.133]],.048);
    eyebrow.cut(neon(cream),[0,.017,.044],[[-s*.241,.033],[-s*.03,-.096],[s*.123,-.082],[s*.23,.079]],.019,undefined,.002);
    eyebrow.jewel(ink,[0,0,.067],[.041,.093,.018]);
    g.blink(eyebrow);
    head.plume(cream,[[s*.299,-.477,.863,.112],[s*.374,-.314,.981,.073],[s*.409,-.176,.963,.01]],.751);
    head.box(plum,[s*.85,-.207,.258],[.404,.854,.712],[.09,-s*.255,s*.294],.202);
    for(let j=0;j<3;j++){
      head.box(j===2?berry:lavender,[s*(.879+.064*j),.016-.234*j,.393],
        [.321,.195,.601],[0,s*.351,s*.216],.227);
      head.ball(sun,[s*(.798+.073*j),.041-.221*j,.711],.055);
    }
    const horn=head.child('Crest'+tag(s),[s*.588,.502,.145]);
    horn.plume(gild,[
      [0,0,0,.231],[s*.456,.125,.059,.246],[s*.744,.468,.059,.187],
      [s*.766,.814,.037,.113],[s*.596,1.117,0,0]
    ],.765,[0,0,1],9,15);
    horn.plume(0xff823d,[[s*.371,.162,.242,.065],[s*.661,.431,.178,.082],[s*.789,.781,.127,.006]],.52);
    horn.rod(berry,[s*.192,.076,.028],[s*.335,.079,.035],.289);
    for(let j=0;j<2;j++)horn.rod(sun,[s*(.188+j*.129),.067,.04],[s*(.235+j*.129),.074,.04],.301);
    const tie=head.child('Prayer'+tag(s),[s*1.129,.683,.193]);
    tie.rod(sun,[0,0,0],[s*.067,-.411,.07],.024);
    tie.jewel(berry,[s*.067,-.461,.091],[.093,.196,.098]);
    tie.jewel(sky,[s*.067,-.512,.188],[.044,.087,.031]);
    g.animate(({wave:t,pulse,rise,land})=>{
      horn.rotation.z=s*(.047*sin(t)+.111*rise);
      tie.rotation.x=.25*sin(t-.758)+.324*land;
      tie.rotation.z=.316*sin(t+.159*s)+s*.22*pulse;
    });
  }
  for(let j=0;j<3;j++){
    head.box(j===1?gild:plum,[0,.371+j*.074,.708],[1.957-j*.098,.12,.474],
      [.094,0,0],.342);
  }
  head.ball(lavender,[0,.927,-.155],[.605,.21,.541]);
  head.ring(gild,[0,.959,-.142],.429,.067,horizontal);
  head.jewel(night,[0,.567,.933],[.39,.556,.14]);
  head.jewel(gild,[0,.54,.988],[.309,.437,.163]);
  head.jewel(berry,[0,.535,1.07],[.205,.307,.149]);
  head.cut(sky,[0,.548,1.208],star(4,.159,.074),.027);
  for(let j=0;j<3;j++){
    head.box(j===2?gild:lavender,[0,.32-.24*j,-.741],[1.39+.105*j,.213,.275],[-.263,0,0],.229);
    head.box(berry,[0,.308-.24*j,-.886],[.327,.226,.092],[0,0,0],.115);
  }
  const hair=head.child('Cinder',[0,.962,-.223]);
  hair.plume(berry,[[0,0,0,.195],[0,.301,-.112,.218],[0,.467,-.414,.268],
    [0,.283,-.85,.182],[0,-.22,-1.246,.017]],.865,[1,0,0],11,13);
  hair.plume(pink,[[.031,.213,-.101,.04],[.052,.627,-.334,.134],
    [.065,.496,-.818,.079],[.049,.121,-1.172,.009]],.721,[1,0,0]);
  g.animate(({wave:t,walk,rise,strike})=>{hair.rotation.set(.18*cos(t)+.16*walk-.252*rise+.286*strike,.331*sin(t),0);});
}
function bells(g){
  for(const s of signs){
    const bell=g.stage.child('Bell'+tag(s));
    bell.rod(gild,[0,-.302,0],[0,.265,0],.079);
    bell.ring(berry,[0,.336,0],.113,.044);
    bell.rod(plum,[0,.242,0],[0,.309,0],.11,.135);
    bell.rod(gild,[0,-.312,0],[0,-.226,0],.169,.115);
    bell.ball(sun,[0,-.538,0],[.414,.297,.414]);
    bell.rod(0xea791e,[0,-.913,0],[0,-.505,0],.607,.396,20);
    bell.rod(night,[0,-.886,0],[0,-.501,0],.614,.421,20);
    bell.ring(gild,[0,-.872,0],.616,.077,horizontal);
    bell.ring(pink,[0,-.783,0],.567,.028,horizontal);
    bell.ring(berry,[0,-.532,0],.443,.057,horizontal);
    bell.rod(ink,[0,-.922,0],[0,-.852,0],.54,.511,20);
    for(let j=0;j<8;j++){
      const a=TAU*j/8;
      const rot=[.479,a,0,'YXZ'];
      bell.jewel(j%2?gild:lavender,[.527*sin(a),-.663,.527*cos(a)],[.125,.161,.064],rot);
      bell.jewel(j%2?cream:sky,[.584*sin(a),-.641,.584*cos(a)],[.067,.09,.031],rot);
    }
    const clapper=bell.child('Clapper'+tag(s),[0,-.878,0]);
    clapper.rod(sun,[0,0,0],[0,-.207,0],.044);
    clapper.ball(berry,[0,-.24,0],.155);
    clapper.ring(gild,[0,-.243,0],.153,.031,horizontal);
    const hand=g.reach(bell,s,[s*1.097,1.638,.101],.218,
      ({wave:t})=>[s*(1.674+.061*sin(t)),1.451+.12*s*sin(t),.84],[s*.081,.011,-.308]);
    hand.ball(night,[s*.056,.013,-.23],[.209,.21,.137]);
    for(let j=-1;j<=1;j++){
      const y=j*.111;
      hand.pipe(lavender,[[s*.085,y,-.173],[s*.155,y,-.021],[s*.099,y,.128],
        [-s*.023,y,.147],[-s*.087,y,.126]],.065,8,14);
      hand.ball(plum,[-s*.087,y,.126],.069);
      hand.box(sun,[s*.062,y,.192],[.089,.076,.039],[0,0,0],.12);
    }
    hand.pipe(berry,[[-s*.038,.038,-.204],[-s*.162,.113,-.094],[-s*.156,.11,.062]],.079);
    hand.ball(berry,[-s*.156,.11,.062],.076);
    g.animate(({solo,wave:t,attack})=>{
      if(!solo)return;
      const q=t+(s>0?0:PI),stroke=.5+.5*cos(q);
      bell.position.set(s*(1.511+.148*stroke),1.899-.222*stroke+.041*attack,1.713+.131*stroke);
      bell.rotation.set(-.184-.835*stroke,.164*sin(q),s*(.035+.167*sin(q)));
      clapper.rotation.set(.584*sin(q-.661),0,s*.211*sin(q+.141));
    });
  }
}
export function morthos(){
  const g=new Dancer(0,[0,1.291,.031],kit);
  cuirass(g);mask(g);bells(g);
  return g.build();
}
