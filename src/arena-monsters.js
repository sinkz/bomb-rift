import * as THREE from 'three';
import { sculptChampion } from './arena-champions.js';

const SIDES = [-1, 1];

// Match the nine silhouettes in the bestiary. Part names are animation
// joints, collapsed to a single vertex-painted mesh each in mergeParts().
export function sculptEnemy(group, type, variant, mesh, mat) {
  if (type === 'sentinel') return sculptChampion(group, variant, mesh, mat);
  const add = (...args) => mesh(group, ...args);
  const ink = mat(0x171329), gold = mat(0xfba632);
  const hot = mat(0xffb726, 0xff8612, 1.2), violet = mat(0xd258ff, 0x952eff, .87);
  const glint = mat(0xffffff, 0xffffff, 1);
  const eyes = (y, z, dx, color, r = .084) => {
    for (const side of SIDES) {
      add('sphere', ink, side * dx, y, z, r * 1.35, r * 1.56, r * .7);
      add('sphere', color, side * dx, y + .023, z + r * .44, r, r * 1.26, r * .42);
      // The pupils are part of the two existing paint batches. Keep the
      // spectre and the oracle's lantern eyes clear, even in the dark.
      if (type!=='wisp' && type!=='oracle') {
        const x=side*(dx-.15*r);
        add('sphere', ink, x, y + .023, z + r * .73, .48*r, .82*r, .23*r);
        add('sphere', glint, x-.147*r, y + .023 + .41*r, z + r * .94, .223*r, .235*r, .105*r);
      }
    }
  };
  if (type === 'slime') {
    const jelly = mat(0x9b42ff, 0x6428e0, .46);
    add('sphere', mat(0x5d229d), 0, .164, 0, .51, .16, .49);
    add('sphere', jelly, 0, .397, 0, .46, .43, .447);
    add('cone', jelly, -.033, .787, -.061, .19, .398, .15).rotation.z = -.39;
    add('sphere', mat(0xf1abff), -.162, .751, .139, .101, .041, .071).rotation.z = .43;
    eyes(.564, .381, .152, mat(0xffefae, 0xffda77, .92), .092);
    const drop=mat(0xdb94ff,0xc370ff,.34);
    for (const side of SIDES) {
      add('sphere',jelly,side*.35,.137,.187,.18,.131,.221);
      add('sphere',drop,side*.36,.56,.192,.063,.037,.062);
      add('sphere',drop,side*.21,.807,-.038,.076,.106,.079).name='bubbles';
    }
    add('round',ink,0,.372,.438,.129,.045,.029);
    add('sphere',mat(0xf878cc),0,.354,.455,.052,.033,.015);
  } else if (type === 'ember') {
    const melt = mat(0xf44914, 0xfd3412, .43);
    add('shell', mat(0x772530), 0, .201, .01, .77, .35, .65);
    add('shell', melt, 0, .463, 0, .788, .676, .71);
    eyes(.574, .345, .157, hot, .098);
    add('crystal',hot,0,.905,-.15,.16,.337,.184).name='flare';
    add('round',ink,0,.339,.341,.31,.096,.069);
    for (const side of SIDES) {
      add('box',ink,side*.17,.685,.384,.243,.069,.073).rotation.z=side*.36;
      add('cone',gold,side*.081,.338,.386,.047,.125,.056);
      add('rock',mat(0x852344),side*.263,.179,.19,.18,.181,.211);
    }
    for (const side of SIDES) {
      add('rock', mat(0x842a22), side * .232, .787, -.014, .159, .154, .17);
      const flame = add('crystal', hot, side * .24, .943, -.019, .113, .263, .135);
      flame.rotation.z = -.29 * side;
      flame.name = 'flare';
      add('box', hot, side * .369, .499, .036, .05, .087, .27);
    }
  } else if (type === 'beetle' || type === 'weaver') {
    const spider = type === 'weaver', shell = mat(spider ? 0x493361 : 0x303171);
    add('sphere', shell, 0, .393, -.143, .414, .354, .464);
    add('sphere', mat(spider ? 0x614586 : 0x353563), 0, .367, .266, .306, .29, .299);
    if (spider) {
      add('crystal', violet, 0, .767, -.207, .243, .394, .23);
      eyes(.454, .51, .118, hot, .062);
      eyes(.568, .455, .071, hot, .043);
      for (const side of SIDES) {
        add('crystal',violet,side*.226,.677,-.203,.102,.185,.123).rotation.z=-side*.68;
        add('cone',mat(0xff8cdf),side*.13,.306,.563,.071,.237,.054).rotation.z=Math.PI+side*.22;
        add('round',mat(0xbb83f4),side*.22,.542,-.315,.065,.099,.66).rotation.z=-side*.32;
      }
    } else {
      add('box', gold, 0, .718, -.152, .063, .064, .66);
      for (const side of SIDES) {
        add('sphere',mat(0x5663ba),side*.177,.616,-.151,.191,.13,.412);
        add('round',gold,side*.084,.801,.432,.061,.245,.076).rotation.z=-side*.64;
      }
      add('cone',gold,0,.656,.409,.125,.414,.109).rotation.x=-.38;
      add('round',ink,0,.509,.444,.395,.138,.108);
      for (const side of SIDES) {
        add('sphere', gold, side * .394, .416, -.12, .036, .056, .293);
        add('crystal', gold, side * .121, .278, .594, .068, .091, .16).rotation.x = -.25;
      }
      eyes(.49, .507, .118, violet, .085);
    }
    for (const side of SIDES) for (let i = 0; i < (spider ? 4 : 3); i++) {
      const z = -.408 + i * (spider ? .231 : .317);
      const joint = i % 2 === (side === 1 ? 1 : 0) ? 'step-a' : 'step-b';
      const upper = add('round', shell, side * .412, .324, z, .38, .115, .115);
      upper.rotation.z = side * .44;
      upper.name = joint;
      const lower = add('round', shell, side * .568, .206, z, .11, .402, .119);
      lower.rotation.z = side * .231;
      lower.name = joint;
      add('rock', gold, side * .553, .399, z, .063, .074, .063).name = joint;
    }
  } else if (type === 'wisp') {
    const mist = mat(0x09c4b9, 0x12d3d9, .35);
    add('sphere', mist, 0, .53, 0, .403, .39, .383);
    add('sphere', ink, 0, .539, .227, .325, .276, .203);
    eyes(.582, .393, .127, mat(0xe7ffde, 0x59ffe1, .92), .064);
    add('cone', mist, .032, .94, -.026, .258, .59, .258).rotation.z = -.33;
    for (const side of SIDES)
      add('crystal', mist, side * .305, .704, 0, .136, .297, .162).rotation.z = -.42 * side;
    add('crystal', mat(0x35ffe7, 0x10dded, .9), -.052, .169, 0, .142, .204, .13);
    for (const side of SIDES) {
      add('crystal',mist,side*.254,.25,-.147,.131,.247,.181).rotation.x=.59;
      add('crystal',mat(0x9effef),side*.255,.91,-.112,.062,.318,.101).rotation.z=-side*.67;
      add('crystal',gold,side*.291,.611,.248,.048,.209,.074).rotation.z=-side*.28;
    }
    add('crystal',gold,0,.871,.244,.092,.113,.04);
  } else if (type === 'spore') {
    const moss = mat(0x368735), stem = mat(0xf7deb3);
    add('sphere', stem, 0, .377, 0, .312, .401, .296);
    eyes(.434, .26, .12, hot, .058);
    add('sphere', stem, 0, .689, -.02, .552, .138, .485).name = 'cap';
    add('sphere', moss, 0, .788, -.038, .56, .336, .483).name = 'cap';
    add('sphere',mat(0xfc6637),0,1.082,-.038,.186,.124,.191).name='cap';
    for (const side of SIDES) {
      add('crystal',mat(0xb0fe55),side*.206,1.122,-.077,.087,.208,.068).rotation.z=-side*.79;
      add('crystal',moss,side*.26,.35,.08,.101,.231,.171).rotation.z=-side*.67;
    }
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      add('rock', mat(0xffc840), Math.cos(angle) * .32, 1.047, Math.sin(angle) * .30, .075, .068, .075).name = 'cap';
    }
    for (const side of SIDES) add('rock', moss, side * .271, .135, 0, .203, .119, .183);
  } else if (type === 'oracle') {
    const teal = mat(0x1be5cd, 0x17ceae, .43);
    add('crystal', teal, 0, .637, 0, .36, .589, .314);
    add('sphere', ink, 0, .646, .14, .258, .204, .152);
    eyes(.698, .269, .093, hot, .059);
    add('ring', gold, 0, .68, 0, .54, .54, .54).name = 'halo';
    for (const side of SIDES) {
      add('crystal', gold, side * .535, .685, 0, .131, .136, .137).name = 'halo';
      add('crystal', teal, side * .535, .685, .076, .079, .087, .081).name = 'halo';
    }
    add('ring', gold, 0, .33, 0, .29, .29, .29).rotation.x = Math.PI / 2;
    for (const side of SIDES) {
      add('crystal',teal,side*.368,.96,-.115,.113,.314,.112).rotation.z=-side*.42;
      add('crystal',mat(0xe1ffe8),side*.47,.758,-.074,.083,.243,.092).rotation.z=-side*.84;
    }
    add('crystal',gold,0,1.24,0,.088,.156,.087).name='halo';
  } else if (type === 'mimic') {
    const wood = mat(0x773622), brass = mat(0xe6973b);
    add('round', wood, 0, .22, 0, .83, .4, .701);
    add('round', ink, 0, .494, -.05, .751, .352, .566);
    eyes(.526, .234, .146, hot, .061);
    add('shell', wood, 0, .647, 0, .864, .421, .746).name = 'lid';
    for (const side of SIDES) {
      add('box', brass, side * .249, .231, 0, .071, .394, .714);
      add('round', brass, side * .249, .648, 0, .073, .44, .767).name = 'lid';
    }
    for (const x of [-.28, -.094, .094, .28]) {
      const tooth = add('cone', mat(0xffe4bd), x, .39, .34, .086, .23, .076);
      tooth.rotation.z = Math.PI;
      tooth.name = 'lid';
    }
    add('box', brass, 0, .646, .374, .216, .216, .05).name = 'lid';
    add('crystal', mat(0xcc57f4), 0, .65, .43, .075, .097, .06).name = 'lid';
    for (const x of [-.249,.249]) add('cone',mat(0xfff5d7),x,.403,.352,.081,.18,.063);
    add('shell',mat(0xf53968),0,.382,.475,.236,.109,.509).name='tongue';
  } else {
    const shell = mat(0x655479), granite = mat(0x998aac);
    const color = variant === 'forge' ? hot : variant === 'abyss' ? mat(0x34dfda, 0x27cebb, .85) : violet;
    add('round', shell, 0, .804, 0, 1.13, 1.10, .949);
    add('cylinder', ink, 0, 1.422, 0, .59, .52, .59);
    add('cylinder', granite, 0, 1.676, 0, .654, .237, .654);
    add('cylinder', gold, 0, 1.183, 0, .633, .122, .633);
    eyes(1.417, .548, .214, hot, .111);
    add('crystal', color, 0, .782, .473, .246, .34, .142);
    add('crystal', color, 0, 1.881, 0, .291, .291, .291);
    for (const side of SIDES) {
      const arm = side === 1 ? 'step-a' : 'step-b';
      add('rock', granite, side * .733, 1.208, 0, .387, .438, .417).name = arm;
      add('round', shell, side * .833, .717, .097, .472, .79, .565).name = arm;
      add('box', gold, side * .833, .838, .097, .495, .09, .603).name = arm;
      add('round', granite, side * .335, .221, .056, .482, .408, .595);
      if (type === 'boss') add('cone', color, side * .49, 1.979, 0, .167, .625, .167).rotation.z = -.33 * side;
    }
  }
}

// One motion vocabulary per silhouette. Phase comes from a stable id, so
// members of a pack neither march in lockstep nor drift while paused.
export function animateEnemy(obj, entity, moving, time, dt, reduced) {
  const { type } = entity;
  const local = obj.userData;
  local.speed = reduced ? 0 : THREE.MathUtils.damp(local.speed || 0, moving ? 1 : 0, 19, dt);
  const speed = local.speed, phase = time * 5 + entity.id;
  const breathe = reduced ? 0 : Math.sin(phase);
  const step = reduced ? 0 : Math.sin(phase * 3.7) * speed;
  const bounce = Math.abs(step);
  const hit = !reduced && entity.hitFlash > 0 ? Math.min(1, entity.hitFlash * 6) : 0;
  const factor = type === 'sentinel' ? (entity.champion ? 1.13 : .79) : type === 'boss' ? 1.51 : 1;
  const cast = entity.intent === 'cast' || entity.mending > 0;
  local.strike = reduced ? 0 : Math.max(0,(local.strike || 0)-dt);
  const snap = Math.sin(Math.PI*(local.strike/.44)**2);
  let squat = hit * .17 - (cast && !reduced ? .11 : 0), bank = 0, tilt = 0, lift = 0;
  if (type === 'slime') {
    lift = bounce * .235 + snap*.19;
    squat += breathe * .045 + (.48 * speed - bounce) * .247 + snap*.24;
    tilt = speed * .184;
    const bubbles=obj.getObjectByName('bubbles');
    bubbles.position.y=Math.max(0,breathe)*.168+bounce*.129;
    bubbles.rotation.y=reduced?0:time*1.63;
    bubbles.scale.setScalar(.8+.158*breathe);
  } else if (type === 'ember') {
    bank = step * .117;
    lift = bounce * .121;
    const charging=entity.windup>0;
    const flare=obj.getObjectByName('flare-glow');
    flare.scale.y=1+.075*breathe+(charging?.34:0);
    flare.rotation.x=entity.chargeSteps?-.49:0;
    tilt=(entity.chargeSteps?.32:charging?-.21:0)+snap*.3;
  } else if (type === 'spore') {
    bank = step * .09;
    lift = bounce * .079;
    const cap=obj.getObjectByName('cap');
    cap.rotation.z=.078*breathe-.115*step;
    cap.position.y=cast?.1+.02*breathe:0;
    cap.scale.x=cap.scale.z=cast?1.21:1;
  } else if (type === 'weaver' || type === 'beetle' || type === 'sentinel' || type === 'boss') {
    const heavy = type === 'sentinel' || type === 'boss';
    const swing = heavy ? .24 : .112;
    for (const sign of SIDES) {
      const joint = obj.getObjectByName(sign === 1 ? 'step-a' : 'step-b');
      joint.position.z = sign * step * swing + (cast && heavy ? .18 : 0);
      joint.position.y = heavy ? .067 * breathe + (cast ? .309 : 0) : Math.max(0, sign * step) * .085;
      if (type==='weaver') {
        joint.position.x=sign*(cast?.084:.023*step);
        joint.rotation.z=cast?sign*.16*breathe:0;
      }
      if (heavy) {
        const flex = !reduced && cast ? .5 + .5 * Math.cos(Math.min(1, entity.castTimer || 0)*Math.PI) : 0;
        joint.position.x=sign*.24*flex;
        joint.position.y += flex * .36;
        joint.rotation.x = -.21 * flex;
        joint.rotation.z = sign * (.09 * step + .24 * flex);
        const light = obj.getObjectByName(joint.name + '-glow');
        if (light) { light.position.copy(joint.position); light.rotation.copy(joint.rotation); }
      }
    }
    const plume = heavy && obj.getObjectByName('plume-glow');
    if (plume) plume.scale.y = 1 + .043 * breathe;
    bank = step * (heavy ? .066 : .042);
    tilt = type==='beetle' ? -.37*snap : entity.chargeSteps ? .165 : 0;
    lift = bounce * (heavy ? .07 : .033) + (type==='beetle' ? .13*snap : 0);
  } else if (type === 'wisp' || type === 'oracle') {
    lift = .109 + breathe * .078 + (cast && !reduced ? .156 : 0);
    bank = .067 * breathe;
    tilt = speed * .158;
    if (type==='oracle') {
      const halo=obj.getObjectByName('halo');
      halo.rotation.y=reduced?0:time*(cast?4.1:1.73);
      halo.scale.setScalar(cast?1.24+.07*breathe:1);
    }
    if (type==='wisp') tilt-=cast?.28:0;
  } else if (type === 'mimic') {
    lift = entity.awake ? bounce * .12 : 0;
    const lid = obj.getObjectByName('lid');
    const gape = entity.awake ? (.63 + breathe * .138)*(1-.93*snap) : 0;
    lid.position.y = gape * .234;
    lid.position.z = -gape * .63;
    lid.rotation.x = -gape;
    const tongue=obj.getObjectByName('tongue');
    tongue.visible=!!entity.awake && snap<.72;
    tongue.rotation.x=.18+.075*breathe;
    tongue.position.z=.068*breathe;
    tongue.position.y=.076+.033*step;
  }
  obj.scale.set(factor * (1 + squat), factor * (1 - squat * .77), factor * (1 + squat));
  obj.position.y = lift;
  obj.rotation.z = bank + hit * .115;
  obj.rotation.x = tilt - hit * .23;
}
