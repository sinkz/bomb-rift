// Performance-only silhouettes. Each rigid section is batched into one
// vertex-coloured mesh. Segment axes run from the proximal joint (Y=0)
// to the distal joint (Y=1), while grips are in instrument coordinates.
const brass=0xa86236, gold=0xf7b84e, ink=0x171326, ivory=0xe7f3de;
const violet=0x604782, lilac=0x967fba, quartz=0xbb68ff, slate=0x392753;
const basalt=0x312935, ash=0x58444b, coal=0x1d1a26, fire=0xff5112;
const sea=0x17455a, silk=0x287e88, pearl=0xa3ded9, wave=0x47ffe2;
const bark=0x53392c, wood=0x815236, moss=0x697c27, leaf=0x97bc39;
const iron=0x354157, copper=0xcf7839, cyan=0x32deff;
const blue=0x4e72aa, navy=0x253158, snow=0xc9e4ff, ice=0x86b7ea;
const face=[Math.PI/2,0,0];

// Tapered sections with separate edge bands and a visible elbow pivot.
function shells(parts,...rings) {
  for(const [paint,y0,y1,r0,r1=r0,lit=0] of rings)
    parts.drum(paint,0,(y0+y1)*.5,0,r1,r0,y1-y0,lit,null,9);
}
function knuckle({facet},c,r=.22) { facet(c,0,0,0,r,r,r); }

function morthosPad({facet,wire,gem}) {
  facet(slate,-.085,0,0,.355,.34,.349);
  facet(violet,.039,.104,-.025,.462,.382,.441);
  facet(0x77609c,.056,.23,-.037,.39,.242,.397);
  wire(gold,[[-.32,.10,.25],[-.16,-.042,.39],[.062,-.091,.42],[.315,-.04,.30],[.453,.048,0],[.28,.079,-.34],[0,.022,-.415]],.048,.11);
  gem(gold,.368,.18,.181,.074,.157,.113,.05);
  gem(quartz,.402,.18,.205,.061,.114,.083,.83);
}
function morthosUpper(p) {
  shells(p,[slate,0,.96,.252,.189],[violet,.18,.77,.284,.242],[brass,.67,.74,.25]);
}
function morthosLower(p) {
  knuckle(p,slate,.25);
  shells(p,[ink,0,1,.211,.186],[violet,.135,.80,.253,.288],[lilac,.17,.29,.266,.264],
    [brass,.72,.92,.306,.278],[gold,.75,.86,.317,.302,.14],[slate,.94,1.08,.222,.204]);
  p.gem(gold,0,.509,.244,.132,.203,.069,.09);
  p.gem(quartz,0,.51,.293,.085,.142,.04,.76);
}
function ringer({facet,wire,gem}) {
  // A hollow grip around a vertical bell handle. There is space between
  // the palm behind the stem and each curled fingertip in front.
  facet(slate,.04,0,-.23,.23,.218,.137);
  facet(violet,.186,.011,-.049,.102,.196,.165);
  for(let j=-1;j<=1;j++){
    const y=j*.122;
    wire(j===0?0x745796:violet,[[.139,y,-.09],[.186,y,.024],[.125,y,.13],[-.035,y,.157],[-.10,y,.105]],.064);
    facet(lilac,.105,y,.163,.09,.062,.057,0,null,0);
    facet(violet,0,y,.157,.079,.064,.07);
    facet(violet,-.098,y,.111,.067,.061,.063);
  }
  wire(violet,[[-.07,.08,-.194],[-.187,.118,-.064],[-.166,.108,.04],[-.104,.108,.115]],.069);
  gem(0xffce68,.22,.05,-.006,.054,.095,.062,.25);
}

function vulkarPad({facet,wire,gem,rod}) {
  facet(coal,-.123,.02,0,.347,.331,.337);
  facet(basalt,.002,.071,.002,.438,.373,.412);
  facet(ash,.028,.22,.016,.373,.224,.354);
  for(const s of [-1,1]){
    wire(s>0?gold:brass,[[-.345,.135,.213*s],[-.16,.031,.375*s],[.09,.007,.407*s],[.336,.084,.232*s],[.408,.14,0]],.039,.11);
    rod(fire,[.14,.18,.335*s],[.283,.225,.241*s],.027,.89);
  }
  gem(brass,.411,.16,0,.058,.177,.134);
  gem(fire,.443,.156,0,.037,.10,.076,1.12);
}
function vulkarUpper(p) {
  shells(p,[coal,0,1,.226,.15],[basalt,.14,.79,.239,.192],[ash,.22,.37,.252,.224],
    [fire,.70,.746,.21,.20,.85],[ink,.774,.881,.21,.204]);
}
function vulkarLower(p) {
  knuckle(p,coal,.209);
  shells(p,[basalt,.004,1,.168,.15],[brass,.09,.195,.197,.213],[ash,.18,.735,.235,.26],
    [basalt,.33,.68,.258,.278],[coal,.704,.865,.263,.227],[brass,.808,.877,.25,.243],[fire,.853,.884,.238,.234,.85]);
  p.wire(fire,[[.014,.205,.229],[-.039,.424,.263],[.055,.512,.273],[-.027,.694,.263]],.019,1.18);
  for(const s of [-1,1])p.gem(coal,.167*s,.505,.189,.072,.161,.076);
}
function pick({facet,rod,wire,gem,plate}) {
  // The bevelled tip reaches the strings, with all fingertips above them.
  facet(coal,-.187,.276,.619,.179,.168,.155);
  facet(basalt,-.113,.134,.562,.21,.218,.159);
  facet(ash,-.137,.148,.664,.194,.167,.084);
  for(let j=0;j<3;j++){
    const x=.016-j*.12,y=.094-j*.037;
    rod(basalt,[x-.017,y+.01,.618],[x+.012,y-.094,.502],.073,0,.067);
    facet(j===0?ash:basalt,x,y,.652,.073,.087,.061,0,null,0);
    facet(ash,x+.017,y-.094,.502,.071,.073,.065);
  }
  rod(ash,[.009,.209,.55],[.092,.074,.424],.083,0,.07);
  facet(basalt,.072,.063,.404,.07,.078,.065);
  // Broad pick pinched between thumb and index finger. A narrow bevel
  // follows the string plane while the enamelled face tilts toward the grip.
  const pickPose={x:.282,y:.021,yaw:.755};
  plate(gold,[[0,-.034],[0,.033],[-.209,.131],[-.268,.079],[-.256,-.078],[-.189,-.113]],
    .302,.022,.53,.006,pickPose);
  plate(0x251d39,[[-.022,0],[-.178,.09],[-.217,.048],[-.216,-.047],[-.177,-.082]],
    .34,.009,.055,.003,pickPose);
  plate(wave,[[-.057,-.017],[-.134,.037],[-.137,.011],[-.2,.035],[-.13,-.041],[-.12,-.011]],
    .356,.004,1.01,.002,pickPose);
  wire(gold,[[.282,-.039,.301],[.282,.024,.301],[.282,.088,.301]],.012,.39);
  facet(ash,.053,.022,.556,.074,.072,.076);
  gem(brass,.07,.046,.612,.066,.031,.024,.12);
  plate(brass,[[-.278,.141],[-.159,.262],[-.015,.21],[-.075,.128],[-.173,.10]],.719,.024,.065,.009);
  gem(fire,-.146,.174,.763,.086,.051,.017,1.22);
}
function fret({facet,wire,gem}) {
  // Three pads curl from beneath the neck to the six strings. The thumb
  // closes above the nut-side edge and the palm remains behind the neck.
  facet(coal,.096,-.073,-.338,.197,.188,.164);
  facet(basalt,.009,-.064,-.191,.239,.195,.167);
  facet(ash,-.031,-.045,-.272,.211,.147,.112);
  for(let j=-1;j<=1;j++){
    const x=j*.139;
    const y=.025-j*.043;
    wire(j===0?ash:basalt,[[x,-.105,-.166],[x,-.258,-.038],[x,-.265,.162],[x,-.242,.338],[x-.014,y,.36]],.065);
    facet(ash,x,-.184,.317,.073,.078,.066,0,null,0);
    facet(basalt,x-.014,y,.36,.066,.084,.072);
    gem(j===0?gold:brass,x,-.118,.381,.032,.044,.021,.25);
  }
  wire(ash,[[.117,.016,-.228],[.168,.142,-.127],[.132,.231,.021],[.063,.218,.126]],.074);
  facet(basalt,.054,.219,.117,.09,.073,.078);
}

function nyxaraPad({facet,gem,wire}) {
  facet(sea,-.041,-.015,0,.218,.184,.219);
  facet(silk,.035,.01,-.01,.245,.184,.249);
  for (const s of [-1,1]) {
    wire(gold,[[.238,.103,0],[.157,.052,.199*s],[.026,.022,.235*s],[-.104,.116,.186*s]],.019,.10);
    gem(pearl,.111,.15,.176*s,.084,.11,.048,.05);
  }
  gem(wave,.235,.063,.068,.051,.108,.058,.58);
}
function nyxaraUpper(p) {
  shells(p,[sea,0,.98,.171,.142],[silk,.14,.634,.175,.153],[pearl,.39,.43,.171,.169,.08],
    [0x196478,.5,.86,.165,.153],[brass,.79,.842,.164]);
}
function nyxaraLower(p) {
  knuckle(p,sea,.159);
  shells(p,[sea,.0,.96,.14,.114],[silk,.112,.73,.152,.233],[sea,.49,.708,.205,.245],
    [brass,.69,.764,.255,.247],[ivory,.75,.871,.247,.187],[gold,.846,.882,.201,.186,.16],
    [sea,.875,.95,.157,.119],[ivory,.945,1.08,.096,.084]);
  for (let i=0;i<6;i++) {
    const cs=Math.cos(i*Math.PI/3),sn=Math.sin(i*Math.PI/3);
    p.rod(0x6dcac9,[.158*cs,.22,.158*sn],[.235*cs,.69,.235*sn],.011,.058,.023);
  }
  p.gem(wave,0,.642,.226,.061,.137,.037,.71);
}
function plucker({facet,wire,gem}) {
  // Fingers fan out from the wrist behind the string plane. The index and
  // middle pads touch adjacent strings spaced 14 cm apart in model space.
  facet(pearl,.276,-.061,-.259,.094,.107,.109);
  facet(ivory,.194,-.036,-.169,.123,.118,.097,0,[.05,-.4,.27]);
  const finger=(joints,r=.034)=>{
    wire(ivory,joints,r);
    facet(0xfff2d6,...joints[joints.length-1],r,r,r);
  };
  finger([[.234,.02,-.167],[.169,.114,-.119],[.105,.152,-.102],[.067,.125,-.071]],.039);
  finger([[.142,.013,-.16],[.055,.069,-.136],[-.013,.057,-.09],[0,0,-.048]]);
  finger([[.125,-.021,-.141],[.078,-.065,-.105],[.098,-.115,-.073],[.14,-.115,-.046]],.032);
  finger([[.204,-.09,-.157],[.15,-.158,-.131],[.151,-.18,-.094],[.183,-.167,-.078]],.029);
  gem(gold,.215,-.026,-.079,.059,.075,.025,.08);
  gem(wave,.215,-.026,-.052,.04,.05,.016,.66);
}

function briarokPad({facet,rod,gem}) {
  facet(bark,.052,0,-.063,.312,.354,.304);
  facet(moss,.138,.139,-.049,.266,.201,.29,0,null,0);
  for(const s of [-1,1]){
    rod(wood,[.217,.02,.091*s],[.372,.234,.125*s],.132,0,.018);
    gem(leaf,.286,.071,.11*s,.139,.124,.077,0,[0,0,-.41]);
  }
}
function briarokUpper(p) {
  shells(p,[bark,0,.97,.272,.211],[0x3b291e,.34,.86,.261,.235]);
  for(let j=0;j<5;j++) {
    const x=Math.sin(1.2566*j),z=Math.cos(1.2566*j);
    p.wire(j%2?wood:moss,[[.2*x,.07,.195*z],[.248*x+.035,.49,.267*z],[.177*x,.987,.186*z]],.047);
  }
}
function briarokLower(p) {
  knuckle(p,bark,.248);
  shells(p,[bark,0,1,.207,.163],[wood,.24,.81,.226,.238],[0x362824,.45,.71,.239,.25],[moss,.706,.878,.261,.222]);
  for(let j=0;j<7;j++){
    const x=Math.sin(.898*j),z=Math.cos(.898*j);
    p.rod(j%2?wood:bark,[.17*x,.186,.176*z],[.238*x,.70,.233*z],.067,0,.041);
    p.gem(j%2?leaf:moss,x*.209,.785,z*.212,.084,.148,.086,.033);
  }
}
function rootPaw({facet,rod,gem}) {
  facet(bark,0,.205,-.423,.219,.188,.20);
  facet(0x412c24,0,.164,-.24,.279,.154,.258);
  for (let i=-1;i<=1;i++) {
    const x=.166*i;
    facet(wood,x,.102,-.076,.098,.101,.162);
    facet(i?moss:leaf,x,.228,-.159,.111,.082,.152,.013,null,0);
    rod(ivory,[x,.11,.019],[x+.015*i,0,.182-.039*Math.abs(i)],.059,.028,.004);
    gem(brass,x,.262,-.153,.051,.062,.058,.05);
  }
  rod(moss,[.14,.28,-.309],[.198,.413,-.147],.023);
  gem(leaf,.191,.39,-.17,.079,.123,.048,.04,[-.62,0,-.37]);
}
function fulgraPad({facet,drum,ring}) {
  facet(iron,0,0,0,.234,.224,.229);
  drum(copper,.035,.023,.128,.184,.218,.129,0,face,8);
  ring(ink,.034,.022,.20,.118,.038);
  drum(cyan,.035,.023,.231,.075,.078,.033,.89,face,8);
}
function fulgraUpper(p) {
  shells(p,[ink,0,1,.094],[iron,.19,.81,.143,.117],[copper,.251,.342,.154],
    [0x667689,.371,.685,.144,.128],[copper,.753,.848,.125]);
  p.rod(cyan,[0,.349,.137],[0,.711,.127],.026,1.1);
}
function fulgraLower(p) {
  knuckle(p,copper,.202);
  p.drum(ink,0,0,.122,.134,.136,.096,0,face,9);
  p.drum(cyan,0,0,.177,.073,.076,.027,.96,face,9);
  shells(p,[iron,0,1,.112,.089],[0x667689,.21,.85,.113,.062],[copper,.16,.29,.134],[copper,.73,.795,.102]);
  for(const sign of [-1,1]){
    p.rod(iron,[.093*sign,.072,.09],[.069*sign,.911,.077],.047,0,.035);
    p.rod(copper,[.093*sign,.259,.125],[.063*sign,.614,.115],.029);
  }
  p.rod(cyan,[0,.321,.117],[0,.803,.085],.015,.93);
}
// Scratch pads ride the uninterrupted groove outside the centre label.
function stylus({facet,drum,rod,ring,box}) {
  facet(copper,0,.174,-.26,.144,.129,.147);
  rod(iron,[0,.162,-.243],[0,.146,-.074],.104,0,.118);
  drum(iron,0,.082,-.045,.097,.12,.092,0,null,8);
  ring(copper,0,.135,-.059,.092,.019,.03, [Math.PI/2,0,0]);
  drum(cyan,0,.154,-.059,.049,.061,.032,.74,null,8);
  for(const j of [-1,0,1]) {
    const x=.074*j;
    rod(copper,[x,.089,-.068],[x,.064,.047],.034,.05);
    box(ink,x,.031,.029,.06,.062,.089);
    box(cyan,x,.04,.075,.044,.025,.008,.75);
  }
}

function nivorPad({facet,gem}) {
  facet(blue,-.014,.02,0,.359,.321,.339);
  facet(ice,.082,.091,-.106,.306,.259,.285);
  for(let j=0;j<3;j++)
    gem(j===1?snow:ice,.252,.122-j*.116,-.155,.185,.183,.254,.03,[.32,0,-.54]);
}
function nivorUpper(p) {
  shells(p,[blue,0,.98,.265,.233],[0x345888,.16,.75,.279,.247],[ice,.311,.569,.284,.269]);
  p.gem(snow,0,.435,.26,.146,.285,.08);
}
function nivorLower(p) {
  knuckle(p,blue,.25);
  shells(p,[blue,.0,1,.238,.192],[navy,.213,.826,.246,.183],[ice,.122,.246,.254],
    [cyan,.673,.737,.215,.211,.62],[ice,.76,.868,.226,.217]);
  for(let i=0;i<3;i++) {
    p.facet(i%2?blue:ice,0,.242+.172*i,.162,.225,.179,.112);
    p.gem(snow,0,.173+.175*i,.282,.135,.213,.144,.05,[-.47,0,0]);
  }
}
function icePaw({facet,gem,rod}) {
  facet(blue,0,.343,-.458,.236,.192,.191);
  facet(ice,0,.293,-.283,.291,.169,.221);
  for(let j=-1;j<=1;j++){
    const x=.179*j;
    facet(j?blue:ice,x,.136,-.106,.114,.105,.15);
    gem(snow,x,.236,-.177,.105,.089,.132,.053,[-.32,0,0]);
    rod(navy,[x,.126,-.042],[x,.06,.012],.062,0,.046);
    rod(ink,[x,.06,.012],[x,0,.035],.046,0,.009);
  }
  gem(navy,0,.453,-.319,.121,.048,.133);
  gem(cyan,0,.483,-.319,.069,.051,.089,.88);
}

export const limbSculptures={
  morthosPad,morthosUpper,morthosLower,ringer,
  vulkarPad,vulkarUpper,vulkarLower,pick,fret,
  nyxaraPad,nyxaraUpper,nyxaraLower,plucker,
  briarokPad,briarokUpper,briarokLower,rootPaw,
  fulgraPad,fulgraUpper,fulgraLower,stylus,
  nivorPad,nivorUpper,nivorLower,icePaw,
};
