import { PI,signs,tag,ink,neon,metal,star } from './shapes.js';
export function boots(g,stance,bootZ=.07){
  const {dark,mid,edge,glow}=g.kit;
  for(const s of signs){
    const f=g.step(s,0,[s*stance,.993,0],[s*(stance+.11),.596,.23],[s*(stance+.069),.248,bootZ],.257);
    f.box(ink,[0,-.135,.102],[.732,.212,.882],[0,0,0],.194);
    f.box(edge,[0,-.081,.116],[.759,.127,.913],[0,0,0],.167);
    f.box(mid,[0,.04,.078],[.762,.331,.904],[0,0,0],.267);
    f.ball(dark,[0,.123,-.062],[.327,.289,.391]);
    f.box(metal(mid),[0,.117,.306],[.653,.253,.553],[-.217,0,0],.226);
    for(let j=-1;j<=1;j++)f.box(neon(glow),[.165*j,.084,.567],[.073,.098,.055],[-.21,0,0],.185);
    f.rod(ink,[s*.299,.067,-.09],[s*.399,.067,-.09],.152);
    f.rod(edge,[s*.409,.067,-.09],[s*.429,.067,-.09],.101);
  }
}
export function gauntlet(g,s,r=.242){
  const {dark,mid,edge,glow}=g.kit;
  const {a,b,hand}=g.arm(s,[s*.96,.454,0],[s*.236,-.455,.065],[s*.072,-.391,.314],r);
  a.box(mid,[s*.035,.116,0],[.724,.395,.797],[0,0,-s*.205],.236);
  a.box(edge,[s*.037,.039,0],[.771,.123,.838],[0,0,-s*.205],.212);
  a.jewel(neon(glow),[0,.129,.423],[.175,.146,.057]);
  b.box(mid,[0,-.203,.21],[.642,.571,.637],[-.48,0,s*.067],.285);
  b.box(dark,[.007*s,-.099,.539],[.393,.215,.061],[-.48,0,0],.124);
  for(let j=-1;j<=1;j++)b.box(neon(glow),[.112*j,-.099,.57],[.063,.146,.051],[-.48,0,0],.097);
  hand.ball(dark,[0,-.114,.127],[.32,.281,.349]);
  for(let j=-1;j<=1;j++){
    hand.box(mid,[j*.183,-.128,.351],[.191,.312,.241],[-.119,0,.041],.21);
    hand.box(edge,[j*.183,-.088,.47],[.128,.114,.045],[-.119,0,.041],.134);
  }
  hand.box(dark,[-s*.243,-.012,.302],[.227,.174,.239],[.215,s*.386,0],.32);
  return {a,b,hand};
}
export function speaker(g,origin,r,kit){
  const {dark,mid,edge,glow}=kit;
  const [x,y,z]=origin;
  const spot=f=>[x,y,z+r*f];
  g.rod(dark,spot(-.14),spot(.02),r,r,24);
  g.ring(edge,spot(.031),r*.941,r*.049);
  g.rod(ink,spot(.025),spot(.129),r*.897,r*.739,22);
  g.ring(neon(glow),spot(.122),r*.749,r*.044);
  g.rod(mid,spot(.129),spot(.132),r*.685,r*.7,18);
  g.ring(dark,spot(.16),r*.441,r*.071);
  g.ball(metal(edge),spot(.153),[r*.322,r*.322,r*.221]);
  for(let j=0;j<6;j++){
    const a=j*PI/3;
    g.ball(edge,[x+Math.cos(a)*r*.848,y+Math.sin(a)*r*.848,z+r*.117],r*.041);
  }
}
