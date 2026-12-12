import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
  const ring=(c,x,y,z,r,t,g=0,rot)=>add(new THREE.TorusGeometry(r,t,6,22),c,x,y,z,rot,g);
  const rod=(c,p,q,r,g=0,r2=r)=>{
    const a=v(...p),b=v(...q),mid=a.clone().lerp(b,.5),dir=b.sub(a);
    drum(c,mid.x,mid.y,mid.z,r2,r,dir.length(),g,new THREE.Quaternion().setFromUnitVectors(up,dir.normalize()),8);
  };
  const wire=(c,path,r,g=0)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(a=>v(...a))),20,r,6,false),c,0,0,0,null,g);
  function plate(c,points,z,h,g=0,bevel=.02) {
    const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
    add(geometry,c,0,0,z,null,g);
  }
  paint({box,drum,gem,ring,rod,wire,plate});
  const result=mergeGeometries(parts,false);
  result.computeBoundingSphere();
  return result;
}

const front=[pi/2,0,0];

// A split-tail electric guitar. The fretboard, bridge and hand targets share
// the local X axis so leaning the neck never detaches the fretting hand.
function guitar({plate,box,rod,drum,ring,gem}) {
  const body=[[-1.61,.92],[-.34,.60],[-.01,.52],[.22,.27],[.55,.25],[.86,.41],[.61,.02],
    [.52,-.19],[.81,-.45],[.18,-.29],[-.11,-.49],[-1.77,-.94],[-1.13,-.24],[-.77,0],[-1.23,.29]];
  const inset=s=>body.map(([x,y])=>[(x+.32)*s-.32,y*s]);
  plate(ink,body,-.15,.21,0,.055);
  plate(gold,inset(.98),.073,.035,.38);
  plate(0xbb162b,inset(.916),.113,.038,.09);
  plate(0x380f28,inset(.76),.155,.018);
  for(const s of [-1,1]) {
    const wing=[[-1.4,.76],[-.29,.44],[-.63,.33],[-.2,.22],[-.82,.23],[-.73,.36],[-1.06,.42]];
    plate(s===1?0xff8120:hot,wing.map(([x,y])=>[x,s*y]),.183,.014,.74,.008);
    rod(bone,[-1.48,.84*s,.17],[-.35,.51*s,.17],.019,.79,.015);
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
  for (const s of [-1,1]) {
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
  ring(gold,0,.528,0,.15,.055);
  ring(0xdda1ff,0,-.552,0,.525,.026,.96,[pi/2,0,0]);
  drum(ink,0,-.53,0,.51,.51,.04);
  rod(brass,[0,-.44,0],[0,-.65,0],.068);
  gem(0xffd86f,0,-.685,0,.144,.152,.144,.46);
  for(let j=0;j<8;j++) {
    const a=j*pi/4;
    gem(j%2?0x4b2365:0xc380fa,.417*Math.sin(a),-.07,.417*Math.cos(a),.106,.175,.074,.24,[0,a,0]);
  }
}

function harp({plate,rod,gem,wire,ring}) {
  const top=[[-.82,.01,0],[-.49,.83,0],[.39,1.06,0],[.79,1.60,0]];
  const bottom=[[-.82,.02,0],[-.20,-.57,0],[.72,-.85,0],[.84,-.28,0],[.79,1.60,0]];
  for (const path of [top,bottom]) {
    wire(ink,path,.116);wire(gold,path.map(([x,y,z])=>[x,y,z+.053]),.077,.16);
    wire(0x5eede6,path.map(([x,y,z])=>[x-.014,y,z+.127]),.019,.76);
  }
  for(const [x,y] of [[-.8,.04],[.71,-.8],[.79,1.56]]) {
    gem(teal,x,y,.04,.16,.239,.14,.6);
    ring(brass,x,y,.06,.185,.034);
  }
  plate(brass,[[.66,1.48],[.62,1.94],[.799,1.84],[1,2.20],[.99,1.58]],-.07,.106,.21);
  for (let j=0;j<10;j++) {
    const x=-.677+j*.146,y1=-.129-(j/10)**.8*.828,y2=[.40,.7,.824,.91,.94,.963,1,1.035,1.126,1.356][j];
    rod(j%3===0?teal:0x98c7fb,[x,y1,0],[x,y2,0],.014,.82);
    gem(gold,x,y2,.068,.036,.061,.03,.41);
  }
}

function tom({drum,ring,rod,gem}) {
  drum(0x542333,0,0,0,.594,.42,.70);
  drum(0xa22c45,0,.26,0,.63,.604,.136);
  drum(0xf5bd72,0,.348,0,.567,.56,.05,.17);
  for(const [r,y,c] of [[.63,.35,gold],[.63,.194,ink],[.43,-.35,brass],[.46,.382,pink],[.209,.382,brass]])
    ring(c,0,y,0,r,.037,c===pink?.86:.14,[pi/2,0,0]);
  for(let j=0;j<12;j++) {
    const a=j*tau/12,c=Math.cos(a),s=Math.sin(a);
    rod(gold,[s*.44,-.314,c*.44],[s*.63,.26,c*.63],.025,.23);
    gem(j%2?0x9ed633:0x427333,.538*s,-.081,.538*c,.165,.441,.096,.08,[.52,a,0,'YXZ']);
  }
}

function deck({box}) {
  box(ink,0,-.08,0,1.65,.266,1.58);
  box(brass,0,.04,0,1.56,.08,1.51);
  box(iron,0,.078,0,1.51,.08,1.47);
  for(let i=0;i<9;i++) box(i%3?teal:gold,(i-4)*.155,-.04,.801,.105,.075,.04,.96);
  for(const x of [-.47,-.17,.17,.47]) box(x>0?hot:gold,x,.16,.632,.178,.097,.102,.75);
}

function vinyl({drum,ring,gem,rod}) {
  drum(ink,0,.138,0,.636,.64,.097);
  for(const r of [.429,.525,.61]) ring(r>.6?teal:iron,0,.189,0,r,.024,.59,[pi/2,0,0]);
  drum(0xee3175,0,.19,0,.264,.264,.03,.39);
  gem(bone,0,.21,0,.11,.038,.11,.64);
  rod(teal,[.12,.22,.12],[.38,.22,.38],.047,.66);
  for(let j=0;j<3;j++) {
    const a=3.84+j*.26;
    gem(j===1?bone:pink,.48*Math.sin(a),.209,.48*Math.cos(a),.05,.03,.099,.83,[0,a,0]);
  }
}

function mixer({box,drum}) {
  box(ink,0,0,0,.61,.32,1.42);
  for(const sign of [-1,1]) {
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
}
function keyboard({plate,box,gem}) {
  plate(ink,[[-.92,-.01],[-.75,-.363],[.75,-.363],[.92,-.01],[.86,.12],[-.86,.12]],-.289,.53);
  for(let j=0;j<9;j++) {
    const x=(j-4)*.179;
    box(bone,x,.145,0,.154,.074,.54,.22);
    if(![2,6,8].includes(j)) box(ink,x+.09,.223,-.115,.071,.096,.36);
    gem(j%2?0x7ebaff:0x9f75ff,x,-.118,.279,.066,.136,.046,.77);
  }
}

const builders={guitar,cabinet,bell,harp,tom,deck,vinyl,mixer,pipe,keyboard};
export function stagePiece(key,material) {
  if (!cache.has(key)) cache.set(key,sculpt(builders[key]));
  const o=new THREE.Mesh(cache.get(key),material);
  o.name='solo-'+key;
  return o;
}
