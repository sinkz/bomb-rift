import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { limbSculptures } from './stage-hands.js';

// Sculpt in the bind pose's units. Every articulated piece becomes a single
// vertex-painted mesh. Solos share their geometry between podium and arena.
const pi=Math.PI, tau=2*pi;
const ink=0x100e20, iron=0x363349, edge=0x988ea8, bone=0xfff3d1;
const brass=0xc86e28, gold=0xffbc43, hot=0xff521f, teal=0x47ffef, pink=0xff377b;
const cache=new Map();
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const up=v(0,1,0);
function sculpt(paint) {
  const parts=[];
  function add(geometry,color,x,y,z,rotation,glow=0) {
    const geo=geometry.index?geometry.toNonIndexed():geometry;
    geo.deleteAttribute('uv');
    if (rotation?.isQuaternion) geo.applyQuaternion(rotation);
    else if (rotation) geo.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)));
    geo.translate(x,y,z);
    const pigment=new THREE.Color(color);
    const count=geo.attributes.position.count;
    const colors=new THREE.BufferAttribute(new Float32Array(count*3),3);
    const emission=new THREE.BufferAttribute(new Float32Array(count).fill(glow),1);
    for(let i=0;i<count;i++) colors.setXYZ(i,pigment.r,pigment.g,pigment.b);
    geo.setAttribute('color',colors);
    geo.setAttribute('emission',emission);
    parts.push(geo);
  }
  const box=(c,x,y,z,w,h,d,g=0,r)=>add(new THREE.BoxGeometry(w,h,d),c,x,y,z,r,g);
  const drum=(c,x,y,z,a,b,h,g=0,r=null,n=16)=>add(new THREE.CylinderGeometry(a,b,h,n),c,x,y,z,r,g);
  const gem=(c,x,y,z,a,b,d,g=0,r=null)=>add(new THREE.OctahedronGeometry(1).scale(a,b,d),c,x,y,z,r,g);
  const facet=(c,x,y,z,a,b,d,g=0,r=null,detail=1)=>{
    const shell=new THREE.IcosahedronGeometry(1,detail).scale(a,b,d);
    shell.computeVertexNormals();
    add(shell,c,x,y,z,r,g);
  };
  const ring=(c,x,y,z,r,t,g=0,rot)=>add(new THREE.TorusGeometry(r,t,6,22),c,x,y,z,rot,g);
  const rod=(c,p,q,r,g=0,r2=r)=>{
    const a=v(...p),b=v(...q),mid=a.clone().lerp(b,.5),dir=b.sub(a);
    drum(c,mid.x,mid.y,mid.z,r2,r,dir.length(),g,new THREE.Quaternion().setFromUnitVectors(up,dir.normalize()),8);
  };
  const wire=(c,path,r,g=0)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(a=>v(...a))),20,r,6,false),c,0,0,0,null,g);
  function plate(c,points,z,h,g=0,bevel=.02,pose=null) {
    const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
    if (pose) geometry.rotateY(pose.yaw).translate(pose.x,pose.y,0);
    add(geometry,c,0,0,z,null,g);
  }
  paint({box,drum,gem,ring,rod,wire,plate,facet});
  const result=mergeGeometries(parts,false);
  result.computeBoundingSphere();
  return result;
}

const front=[pi/2,0,0];

// A split-tail electric guitar. The fretboard, bridge and hand targets share
// the local X axis so leaning the neck never detaches the fretting hand.
function guitar({plate,box,rod,drum,ring,gem}) {
  const body=[[-1.61,.92],[-.34,.56],[-.01,.49],[.22,.27],[.55,.25],[.86,.41],[.61,.02],
    [.52,-.19],[.81,-.45],[.18,-.29],[-.11,-.49],[-1.65,-.857],[-1.13,-.24],[-.77,0],[-1.23,.29]];
  const inset=s=>body.map(([x,y])=>[(x+.32)*s-.32,y*s]);
  plate(ink,body,-.15,.21,0,.055);
  plate(gold,inset(.98),.073,.035,.38);
  plate(0xbb162b,inset(.916),.113,.038,.09);
  plate(0x380f28,inset(.76),.155,.018);
  plate(0x451d2c,inset(.91),-.236,.023,.013,.011);
  plate(iron,[[-.635,.219],[-.352,.345],[.084,.179],[.081,-.179],[-.367,-.28],[-.635,-.207]],-.264,.031,.02,.009);
  for(const y of [-.143,.143]) for(const x of [-.528,-.027])
    drum(brass,x,y,-.284,.029,.029,.032,.1,front,8);
  for(const s of [-1,1]) {
    const wing=[[-1.4,.76],[-.29,.44],[-.63,.33],[-.2,.22],[-.82,.23],[-.73,.36],[-1.06,.42]];
    plate(s===1?0xff8120:hot,wing.map(([x,y])=>[x,s*y]),.183,.014,.74,.008);
    rod(bone,[-1.445,.764*s,.17],[-.35,.45*s,.17],.019,.79,.015);
    rod(brass,[-1.37,.675*s,-.248],[-.676,.346*s,-.248],.022,.065,.012);
  }
  // Two brass humbuckers and a glowing induction coil in a black surround.
  drum(ink,-.41,0,.184,.285,.292,.088,0,front);
  ring(hot,-.41,0,.237,.239,.043,1.1);
  ring(gold,-.41,0,.246,.164,.018,.8);
  gem(0xffb01a,-.41,0,.254,.127,.151,.064,1.4);
  box(brass,-.726,0,.213,.097,.32,.073);
  for(const x of [-.046,.20]) {
    box(ink,x,0,.193,.162,.32,.065);
    for(const s of [-1,1]) box(s>0?0xf8ddb9:brass,x+s*.032,0,.236,.039,.269,.034,.25);
  }
  for(const x of [-.61,-.444,-.27]) drum(gold,x,-.35,.198,.057,.057,.08,.16,front,8);
  box(ink,1.43,0,.081,2.34,.289,.165);
  box(brass,1.43,0,.166,2.34,.26,.064);
  box(0x21132e,1.43,0,.20,2.34,.204,.068);
  for(let j=0;j<14;j++){
    const x=.365+.08*j+.0063*j*j;
    box(edge,x,0,.242,.017,.23,.023,.04);
    if (j%3===2) gem(teal,x-.065,0,.256,.039,.061,.014,.77);
  }
  const head=[[2.48,.138],[2.76,.316],[3.43,.19],[3.05,.026],[3.26,-.139],[2.75,-.216],[2.48,-.128]];
  plate(ink,head,-.002,.155);
  plate(gold,head,.164,.035,.23);
  plate(0xb51d28,[[2.58,.097],[2.76,.26],[3.243,.19],[2.98,.067],[2.75,-.135],[2.59,-.105]],.206,.018,.17,.01);
  for(let j=0;j<3;j++) for(const s of [-1,1]){
    const x=2.68+j*.176;
    const y=s===1?.30:.22;
    rod(edge,[x,.078*s,.112],[x,(y+.08)*s,.112],.026);
    box(gold,x,(y+.084)*s,.112,.119,.084,.112,.2,[0,0,-.17*s]);
    drum(bone,x,.11*s,.229,.043,.043,.08,.29,front,8);
    const lane=s*(.017+.03*j);
    rod(j?bone:0xffecae,[-.74,lane,.285],[2.56,lane,.274],.006,.33);
    rod(bone,[2.56,lane,.274],[x,.11*s,.254],.007,.14);
  }
}

function cabinet({plate,box,drum,ring,rod}) {
  plate(ink,[[-.52,-.82],[-.4,-.96],[.4,-.96],[.52,-.82],[.45,.79],[.33,.93],[-.33,.93],[-.45,.79]],-.24,.45);
  box(iron,0,0,-.262,.804,1.602,.039);
  box(ink,0,0,-.291,.644,1.427,.042);
  for(let i=-4;i<=4;i++)
    box(i===0?hot:0x8c382b,0,i*.132,-.314,.474,.05,.024,i===0?.92:.11);
  for (const s of [-1,1]) {
    for(const y of [-.731,.727]) drum(brass,.342*s,y,-.288,.032,.032,.026,.17,front,8);
    box(brass,.431*s,0,.224,.05,1.69,.05);
    for(let j=0;j<3;j++) box(hot,.40*s,.68-j*.18,.266,.057,.1,.028,.92);
    rod(gold,[s*.34,.89,0],[s*.51,1.34,-.06],.115,.09,.003);
    for (const y of [-.83,.8]) box(iron,s*.365,y,.042,.19,.18,.56);
  }
  for (const [y,r] of [[-.358,.377],[.409,.31]]) {
    drum(iron,0,y,.247,r,r,.093,0,front);
    ring(edge,0,y,.277,r,.027,.14);
    drum(ink,0,y,.276,r*.62,r*.87,.06,0,front);
    ring(hot,0,y,.31,r*.72,.026,.97);
    drum(0x732333,0,y,.293,r*.23,r*.54,.09,.15,front);
    ring(gold,0,y,.342,r*.27,.028,.73);
  }
}

function bell({drum,ring,gem,rod}) {
  const profile=[[-.52,.58],[-.454,.60],[-.38,.49],[-.20,.417],[.224,.35],[.356,.28],[.43,.159]];
  for(let i=1;i<profile.length;i++){
    const [a,r]=profile[i-1], [b,s]=profile[i];
    drum(i===1?gold:i===3?0xaa5b24:0xc87f32,0,(a+b)/2,0,s,r,b-a,.045);
  }
  for (const [y,r,c] of [[-.505,.58,gold],[-.386,.475,ink],[-.313,.45,0xffb229],[.181,.35,brass],[.24,.35,gold]])
    ring(c,0,y,0,r,.034,c===ink?0:.22,[pi/2,0,0]);
  drum(brass,0,.461,0,.117,.194,.105);
  drum(0x57304a,0,.755,0,.085,.085,.562,.025,null,10);
  for(const y of [.53,1.032]) drum(gold,0,y,0,.108,.114,.056,.24,null,10);
  gem(0xc884ff,0,1.086,0,.124,.134,.124,.72);
  ring(0xdda1ff,0,-.552,0,.525,.026,.96,[pi/2,0,0]);
  drum(ink,0,-.53,0,.51,.51,.04);
  rod(brass,[0,-.44,0],[0,-.65,0],.068);
  gem(0xffd86f,0,-.685,0,.144,.152,.144,.46);
  for(let j=0;j<8;j++) {
    const a=j*pi/4;
    gem(j%2?0x4b2365:0xc380fa,.417*Math.sin(a),-.07,.417*Math.cos(a),.106,.175,.074,.24,[0,a,0]);
  }
}

function harp({plate,rod,gem,wire,ring,drum}) {
  // Tuning pegs are sampled from the very same curves as the frame so a
  // string never stops in open air, even seen edge-on from the back.
  const upper=[[-1.03,.024,0],[-.779,.67,0],[-.439,.86,0],[.251,.916,0],[.731,1.124,0],[.99,1.548,0]];
  const lower=[[-1.03,.024,0],[-.762,-.396,0],[-.052,-.704,0],[.704,-.79,0],[.989,-.54,0]];
  const column=[lower.at(-1),[1.04,.048,0],[1.034,.979,0],upper.at(-1)];
  for(const path of [upper,lower,column]) {
    wire(0x092839,path,path===lower?.135:.107);
    for(const side of [-1,1]) {
      wire(gold,path.map(([x,y])=>[x,y,side*.069]),.067,.129);
      wire(0x64eee7,path.map(([x,y])=>[x-.016,y,side*.135]),.015,.72);
    }
  }
  for(const [x,y] of [[-1.026,.014],[.803,-.71],[.99,1.54]]) {
    drum(0x106477,x,y,0,.171,.171,.276,0,front,8);
    for (const s of [-1,1]) {
      ring(gold,x,y,s*.146,.154,.029,.15);
      gem(teal,x,y,s*.158,.112,.153,.074,.75);
    }
  }
  plate(brass,[[.745,1.48],[.654,1.879],[.89,1.789],[1.09,2.05],[1.133,1.732],[1.28,1.802],[1.164,1.445]],-.064,.128,.16);
  for (const s of [-1,1]) {
    gem(teal,1.019,1.792,s*.101,.061,.139,.047,.86,[0,0,-.28]);
    wire(brass,[[.85,-.653,s*.037],[.836,-.304,s*.037],[1.026,.077,s*.037]],.024);
    wire(brass,[[-1.033,.045,s*.041],[-1.027,.49,s*.041],[-.69,.73,s*.041]],.037);
    for(let i=0;i<5;i++) gem(i%2?gold:teal,1.043,.257+.213*i,s*.139,.057,.091,.035,.48);
  }
  const ordinate=points=>{
    const curve=new THREE.CatmullRomCurve3(points.map(p=>v(...p)));
    return x=>{
      let lo=0,hi=1;
      for(let n=0;n<16;n++){
        const mid=(lo+hi)/2;
        if(curve.getPoint(mid).x<x)lo=mid;else hi=mid;
      }
      return curve.getPoint(lo).y;
    };
  };
  const top=ordinate(upper),bottom=ordinate(lower);
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.14,from=bottom(x),to=top(x);
    // A signed emissive weight marks the two played strings for the shader.
    const played=j===4 || j===7;
    rod(played || j%3===0?teal:0xaabcf5,[x,from,0],[x,to,0],.014,played?-.59:.47);
    for(const y of [from,to]) drum(brass,x,y,0,.047,.046,.315,.075,front,8);
    for(const s of [-1,1])gem(0xffe6a8,x,to,s*.16,.036,.047,.024,.39);
  }
}

function tom({drum,ring,rod,gem}) {
  drum(0x542333,0,0,0,.594,.42,.70);
  drum(ink,0,-.349,0,.41,.377,.06);
  drum(0x6c213f,0,-.381,0,.35,.33,.021,.13);
  ring(pink,0,-.396,0,.273,.018,.68,[pi/2,0,0]);
  gem(0xa5dc49,0,-.395,0,.126,.046,.158,.376);
  drum(0xa22c45,0,.26,0,.63,.604,.136);
  drum(0xf5bd72,0,.348,0,.567,.56,.05,.17);
  for(const [r,y,c] of [[.63,.35,gold],[.63,.194,ink],[.43,-.35,brass],[.47,.354,pink],[.321,.339,brass]])
    ring(c,0,y,0,r,.037,c===pink?.86:.14,[pi/2,0,0]);
  for(let j=0;j<12;j++) {
    const a=j*tau/12,c=Math.cos(a),s=Math.sin(a);
    rod(gold,[s*.44,-.314,c*.44],[s*.63,.26,c*.63],.025,.23);
    gem(j%2?0x9ed633:0x427333,.538*s,-.081,.538*c,.165,.441,.096,.08,[.52,a,0,'YXZ']);
  }
}

function deck({box,ring,drum}) {
  box(ink,0,-.08,0,1.65,.266,1.58);
  box(brass,0,.04,0,1.56,.08,1.51);
  box(iron,0,.078,0,1.51,.08,1.47);
  for(let i=0;i<9;i++) box(i%3?teal:gold,(i-4)*.155,-.04,.801,.105,.075,.04,.96);
  for(const x of [-.47,-.17,.17,.47]) box(x>0?hot:gold,x,.16,.632,.178,.097,.102,.75);
  // Vented underside and recessed LEDs on the rear of each platter.
  box(iron,0,-.217,0,1.42,.064,1.373);
  drum(ink,0,-.251,0,.521,.474,.057);
  ring(teal,0,-.281,0,.378,.018,.71,[pi/2,0,0]);
  for (let i=-2;i<=2;i++) {
    box(iron,0,-.285,.103*i,.456-Math.abs(i)*.048,.028,.052);
    box(i===0?teal:brass,.169*i,-.086,-.793,.128,.063,.015,.45);
  }
}

function vinyl({drum,ring,gem,rod}) {
  drum(ink,0,.138,0,.636,.64,.097);
  for(const r of [.513,.554,.61]) ring(r>.6?teal:iron,0,.188,0,r,.013,.59,[pi/2,0,0]);
  drum(0xee3175,0,.19,0,.264,.264,.03,.39);
  gem(bone,0,.21,0,.11,.038,.11,.64);
  rod(teal,[.07,.212,.07],[.145,.212,.145],.024,.66);
  for(let j=0;j<3;j++) {
    const a=3.84+j*.26;
    gem(j===1?bone:pink,.554*Math.sin(a),.209,.554*Math.cos(a),.034,.027,.055,.83,[0,a,0]);
  }
}

function mixer({box,drum,rod}) {
  box(ink,0,0,0,.61,.32,1.42);
  for(const sign of [-1,1]) {
    for(const z of [-.526,.486])
      rod(brass,[sign*.279,-.105,z],[sign*.424,-.105,z],.062);
    for(let j=0;j<3;j++)drum(j===1?teal:gold,sign*.14,.203,-.512+.195*j,.063,.073,.101,.3);
    box(edge,sign*.14,.162,.28,.043,.04,.52);
    box(bone,sign*.14,.222,.29+.134*sign,.145,.07,.057,.14);
    box(teal,sign*.195,-.016,.714,.13,.046,.025,.88);
  }
}

function pipe({drum,ring,gem,box}) {
  drum(0x5467ac,0,0,0,.181,.147,1,0,null,8);
  drum(0xa8dcff,0,.31,0,.208,.189,.413,.12,null,8);
  drum(ink,0,.52,0,.158,.158,.024,0,null,8);
  for(const y of [-.41,.124,.492]) ring(y===.124?0xa78aff:gold,0,y,0,.187,.032,.39,[pi/2,0,0]);
  box(ink,0,.313,.186,.148,.137,.026);
  box(teal,0,.333,.208,.118,.068,.023,.95);
  gem(0x8bdaff,0,-.118,.15,.089,.232,.063,.49);
  box(iron,0,.304,-.19,.105,.163,.024);
  gem(0xae80ff,0,.316,-.21,.038,.071,.013,.55);
}
// A continuous wind chest connects the moving flue pipes to each manual.
// Its sockets stay fixed as the tubes extend on every downbeat.
function windChest({drum,rod,ring,gem}) {
  const feet=Array.from({length:4},(_,j)=>[1.657+.183*j,.397,-1.526+.643*j]);
  feet.push([2.157,.396,.865],[1.868,.406,1.514]);
  for(const [j,p] of feet.entries()) {
    const [x,y,z]=p;
    if(j<4) {
      drum(0x273665,x,y,z,.25,.182,.293,0,null,9);
      drum(brass,x,y+.085,z,.251,.257,.077,0,null,9);
      ring(0xb97aff,x,y-.067,z,.22,.019,.52,[pi/2,0,0]);
      gem(0x82ceff,x,y-.101,z,.159,.086,.163,.14);
    }
    if(j) {
      const a=feet[j-1];
      rod(0x314883,a,p,.136);
      rod(0x91f4ff,[a[0]+.123,y,a[2]],[x+.124,y,z],.024,.72);
      rod(brass,[a[0],y-.102,a[2]],[x,y-.102,z],.048);
    }
  }
}
function keyboard({plate,box,gem}) {
  plate(ink,[[-.927,.012],[-.75,-.342],[.75,-.342],[.927,.012],[.892,.073],[-.892,.073]],-.367,.706);
  box(0x355486,0,-.145,.367,1.675,.17,.061);
  box(gold,0,-.251,.37,1.515,.034,.057,.33);
  box(0x3a5482,0,.133,-.33,1.797,.134,.098);
  for(let j=0;j<9;j++) {
    const x=(j-4)*.179;
    if (Math.abs(j-4)>1) box(bone,x,.145,0,.157,.074,.629,.19);
    if(![2,6,8].includes(j)) box(ink,x+.09,.209,-.161,.071,.093,.247);
    gem(j%2?0x7ebaff:0x9f75ff,x,-.118,.393,.055,.097,.039,.68);
  }
  for(const s of [-1,1]){
    box(brass,.853*s,.13,.032,.078,.095,.636);
    gem(teal,.851*s,.205,.267,.046,.075,.062,.51);
  }
}
function chord({box}) {
  for(let j=-1;j<=1;j++) {
    box(bone,j*.179,.145,0,.157,.074,.629,.225);
    box(teal,j*.179,.141,.32,.136,.039,.016,.87);
  }
}

const builders={guitar,cabinet,bell,harp,tom,deck,vinyl,mixer,pipe,windChest,keyboard,chord,...limbSculptures};
export function stagePiece(key,material) {
  if (!cache.has(key)) cache.set(key,sculpt(builders[key]));
  const o=new THREE.Mesh(cache.get(key),material);
  o.name='solo-'+key;
  return o;
}
