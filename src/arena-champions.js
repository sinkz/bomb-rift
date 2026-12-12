import { CHAMPIONS } from './champions.js';

// Six helmets and shoulder assemblies, one common set of animation joints.
// Modelling in the local coordinates of each part keeps casting, walking and
// the collapse after a parry independent. mergeParts batches by joint + light.
export function sculptChampion(root, world, mesh, mat) {
  const palette = CHAMPIONS[world] || CHAMPIONS.ruins;
  const { shell, plate, edge, core } = palette;
  const ink = mat(0x110f23), base = mat(shell), armor = mat(plate), metal = mat(edge);
  const hot = mat(core, core, 1.6), eyes = mat(0xfff6b6, 0xffd060, 1.6);
  const gem = mat(core, core, .48);
  const part = (geo, material, ...size) => mesh(root, geo, material, ...size);
  root.userData.accent = core;
  root.userData.world = world;
  part('round', ink, 0, .755, 0, 1.02, 1.12, .74);
  part('round', base, 0, .967, 0, 1.23, .942, .99);
  part('cylinder', metal, 0, .553, 0, .585, .133, .542);
  part('round', armor, 0, 1.219, .338, 1.16, .32, .5);
  part('cylinder', ink, 0, .94, .521, .414, .144, .414).rotation.x = Math.PI/2;
  part('ring', metal, 0, .94, .598, .37, .37, .94);
  part('crystal', gem, 0, .946, .59, .316, .348, .143);
  part('crystal', hot, 0, .96, .681, .171, .208, .102);
  part('cylinder', base, 0, 1.66, 0, .582, .65, .542);
  part('cylinder', ink, 0, 1.73, 0, .608, .346, .563);
  part('cylinder', metal, 0, 1.55, 0, .625, .059, .596);
  part('cylinder', armor, 0, 1.996, 0, .633, .284, .59);
  part('sphere', base, 0, 2.12, 0, .595, .216, .53);
  for (const side of [-1, 1]) {
    const arm = (geo, material, x, ...size) => {
      const node = part(geo, material, side * x, ...size);
      node.name = side > 0 ? 'step-a' : 'step-b';
      return node;
    };
    part('round', eyes, side*.214, 1.744, .524, .27, .102, .09).rotation.z = side*.25;
    part('box', metal, side*.244, 1.891, .522, .43, .08, .104).rotation.z = side*.18;
    part('box', metal, side*.524, 1.643, .247, .077, .317, .161).rotation.y = side*.63;
    part('cylinder', ink, side*.39, .39, 0, .249, .42, .241);
    part('round', base, side*.39, .234, .108, .55, .383, .659);
    part('round', armor, side*.39, .177, .294, .568, .25, .42);
    part('box', metal, side*.39, .088, .167, .58, .069, .696);
    arm('round', ink, .816, 1.061, 0, .43, .907, .452);
    arm('rock', armor, .838, 1.396, -.024, .491, .449, .54);
    arm('round', base, .939, .853, .224, .658, .793, .765);
    arm('round', metal, .935, 1.095, .216, .724, .14, .799);
    arm('round', metal, .94, .688, .23, .72, .137, .812);
    arm('round', armor, .906, .576, .345, .69, .439, .743);
    for (const dx of [-.2,0,.2]) arm('round', base, .927+dx, .542, .697, .182, .301, .153);
    arm('crystal', hot, .952, .887, .611, .10, .147, .066);
    arm('crystal', metal, .828, 1.43, .433, .216, .228, .113);
    arm('crystal', hot, .828, 1.431, .503, .122, .151, .073);
    if (world === 'forge' || world === 'storm') {
      const x = side*.737, coil = world === 'storm';
      part('cylinder', ink, x, 1.952, -.29, .172, 1.039, .172);
      for (let i=0; i<4; i++) part('cylinder', coil ? metal : base, x, 1.74+i*.203, -.29, .233, .142, .233);
      part('sphere', hot, x, 2.456, -.29, .15, .099, .15);
      if (!coil) {
        part('crystal', hot, x, 2.52, -.29, .108, .34, .108).name = 'plume';
        for (let i=0; i<2; i++) part('box', hot, side*(.09+.142*i), .936, .633, .062, .44-i*.112, .059);
      }
    } else if (world === 'abyss' || world === 'frost') {
      for (let i=0; i<3; i++) {
        const fin = world === 'abyss';
        arm('crystal', i===1 ? gem : armor, .77+i*.24, 1.868-i*.1, -.224,
          fin ? .16 : .246, fin ? .448 : .57, .16).rotation.z = -side*(.27+i*.279);
      }
    } else if (world === 'garden') {
      for(let i=0;i<3;i++) arm('rock', i===1 ? mat(0x9ac03a) : armor, .65+.245*i, 1.678-i*.05, .045,.245,.28,.32);
      arm('cone', mat(0xcd254f), 1.176,1.58,.281,.123,.559,.14).rotation.z=-side*.72;
    }
  }
  if (world === 'storm') {
    for (let i=-2; i<=2; i++) {
      part('box', hot, i*.3, 2.578-.057*Math.abs(i), -.29, .34, .066, .06).rotation.z = (i%2 ? -.34 : .34);
    }
  } else if (world === 'garden' || world === 'frost') {
    for (let i=-3;i<=3;i++) {
      const petal = world === 'garden' ? mat(i%2 ? 0xf72669 : 0xa31954) : (i%2 ? gem : armor);
      part('crystal',petal,.193*i,2.33-.068*Math.abs(i),-.194,.208,.497,.179).rotation.z=-i*.369;
    }
    part('crystal', hot,0,2.173,.468,.164,.257,.098);
  } else if (world === 'abyss') {
    part('cone', base, 0, 2.197, -.127, .737, 1.039,.689).rotation.x=-.213;
    part('crystal', hot, 0, 2.249, .376, .148, .259, .094);
  } else if (world === 'ruins') {
    part('sphere', metal,0,2.056,0,.648,.464,.613);
    part('cylinder', metal,0,1.945,0,.755,.14,.717);
    part('cylinder', base,0,2.119,0,.661,.095,.628);
    part('ring', metal,0,2.54,0,.162,.164,1.94);
    part('crystal', hot,0,2.067,.657,.121,.163,.09);
  }
}
