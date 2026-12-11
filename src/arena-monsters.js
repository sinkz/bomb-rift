import * as THREE from 'three';

const SIDES = [-1, 1];

// Match the nine silhouettes in the bestiary. Part names are animation
// joints, collapsed to a single vertex-painted mesh each in mergeParts().
export function sculptEnemy(group, type, variant, mesh, mat) {
  const add = (...args) => mesh(group, ...args);
  const ink = mat(0x171329), gold = mat(0xfba632);
  const hot = mat(0xffb726, 0xff8612, 1.2), violet = mat(0xd258ff, 0x952eff, .87);
  const eyes = (y, z, dx, color, r = .084) => {
    for (const side of SIDES) {
      add('sphere', ink, side * dx, y, z, r * 1.35, r * 1.56, r * .7);
      add('sphere', color, side * dx, y + .023, z + r * .44, r, r * 1.26, r * .42);
    }
  };
  if (type === 'slime') {
    const jelly = mat(0x9b42ff, 0x6428e0, .46);
    add('sphere', mat(0x5d229d), 0, .164, 0, .51, .16, .49);
    add('sphere', jelly, 0, .397, 0, .46, .43, .447);
    add('cone', jelly, -.033, .787, -.061, .19, .398, .15).rotation.z = -.39;
    add('sphere', mat(0xf1abff), -.162, .751, .139, .101, .041, .071).rotation.z = .43;
    eyes(.564, .381, .152, mat(0xffefae, 0xffda77, .92), .092);
  } else if (type === 'ember') {
    const melt = mat(0xf44914, 0xfd3412, .43);
    add('shell', mat(0x772530), 0, .201, .01, .77, .35, .65);
    add('shell', melt, 0, .463, 0, .788, .676, .71);
    eyes(.574, .345, .157, hot, .098);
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
    } else {
      add('box', gold, 0, .718, -.152, .063, .064, .66);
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
  } else if (type === 'spore') {
    const moss = mat(0x368735), stem = mat(0xf7deb3);
    add('sphere', stem, 0, .377, 0, .312, .401, .296);
    eyes(.434, .26, .12, hot, .058);
    add('sphere', stem, 0, .689, -.02, .552, .138, .485).name = 'cap';
    add('sphere', moss, 0, .788, -.038, .56, .336, .483).name = 'cap';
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
  const factor = type === 'sentinel' ? (entity.champion ? .92 : .77) : 1;
  const cast = entity.intent === 'cast' || entity.mending > 0;
  let squat = hit * .17 - (cast && !reduced ? .11 : 0), bank = 0, tilt = 0, lift = 0;
  if (type === 'slime') {
    lift = bounce * .235;
    squat += breathe * .045 + (.48 * speed - bounce) * .247;
    tilt = speed * .184;
  } else if (type === 'ember') {
    bank = step * .117;
    lift = bounce * .121;
    obj.getObjectByName('flare-glow').scale.y = 1 + .075 * breathe;
  } else if (type === 'spore') {
    bank = step * .09;
    lift = bounce * .079;
    obj.getObjectByName('cap').rotation.z = .078 * breathe - .115 * step;
  } else if (type === 'weaver' || type === 'beetle' || type === 'sentinel' || type === 'boss') {
    const heavy = type === 'sentinel' || type === 'boss';
    const swing = heavy ? .24 : .112;
    for (const sign of SIDES) {
      const joint = obj.getObjectByName(sign === 1 ? 'step-a' : 'step-b');
      joint.position.z = sign * step * swing + (cast && heavy ? .18 : 0);
      joint.position.y = heavy ? .067 * breathe + (cast ? .309 : 0) : Math.max(0, sign * step) * .085;
    }
    bank = step * (heavy ? .066 : .042);
    tilt = entity.chargeSteps ? .165 : 0;
    lift = bounce * (heavy ? .07 : .033);
  } else if (type === 'wisp' || type === 'oracle') {
    lift = .109 + breathe * .078 + (cast && !reduced ? .156 : 0);
    bank = .067 * breathe;
    tilt = speed * .158;
    if (type === 'oracle') obj.getObjectByName('halo').rotation.y = reduced ? 0 : time * 1.73;
  } else if (type === 'mimic') {
    lift = entity.awake ? bounce * .12 : 0;
    const lid = obj.getObjectByName('lid');
    const gape = entity.awake ? .63 + breathe * .138 : 0;
    lid.position.y = gape * .234;
    lid.position.z = -gape * .63;
    lid.rotation.x = -gape;
  }
  obj.scale.set(factor * (1 + squat), factor * (1 - squat * .77), factor * (1 + squat));
  obj.position.y = lift;
  obj.rotation.z = bank + hit * .115;
  obj.rotation.x = tilt - hit * .23;
}
