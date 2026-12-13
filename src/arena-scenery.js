import * as THREE from 'three';

// One family of masonry, six different finishes. The brightest parts live at
// the perimeter. Walkable tiles and the tops of columns stay quiet.
const finishes = {
  zero:   { floor: 0x483e72, stone: 0x33204e, cap: 0x80689a, metal: 0xb88656, rune: 0xf16cd9 },
  ruins:  { floor: 0x465174, stone: 0x303450, cap: 0x60688a, metal: 0xc59355, rune: 0x64e7e5 },
  forge:  { floor: 0x614042, stone: 0x3c3042, cap: 0x7b4946, metal: 0xd47936, rune: 0xff691c },
  abyss:  { floor: 0x2d5163, stone: 0x223451, cap: 0x3f717e, metal: 0xbca97c, rune: 0x47e4d1 },
  garden: { floor: 0x405b55, stone: 0x2e4649, cap: 0x658661, metal: 0xd8a65d, rune: 0xb5ed65 },
  storm:  { floor: 0x41486c, stone: 0x293049, cap: 0x525c7f, metal: 0xc68137, rune: 0xffc340 },
  frost:  { floor: 0x395779, stone: 0x344977, cap: 0x708fb5, metal: 0x9bbccc, rune: 0x68d8ff },
};

function flagstoneMaterial() {
  const size = 48, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.min(x, y, size - x - 1, size - y - 1);
    const chip = ((x >> 1) * 53 + (y >> 1) * 161 + ((x * y) >> 4)) % 43;
    let value = 214 + chip % 18;
    if (d === 0) value = 133;
    if (d === 1) value = y <= 1 || x <= 1 ? 244 : 173;
    if (chip < 2) value -= 24;
    if (Math.abs(x - 5) + Math.abs(y - 5) < 2) value = 174;
    data.set([value, value, value, 255], (y * size + x) * 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ color: 0xffffff, map: texture, roughness: .84 });
}

export class ArenaScenery {
  constructor(mesh, mat) {
    this.mesh = mesh;
    this.mat = mat;
    this.floor = flagstoneMaterial();
  }
  apply(biome) {
    const finish = biome.guardian==='zero' ? finishes.zero : finishes[biome.id] || finishes.ruins;
    this.world = biome.id;
    this.tile = new THREE.Color(finish.floor);
    this.stone = this.mat(finish.stone);
    this.cap = this.mat(finish.cap);
    this.band = this.mat(finish.metal, 0, 0, .34);
    this.ink = this.mat(0x191d36);
    this.rune = this.mat(finish.rune, finish.rune, .66);
    this.aether = this.mat(0x22294c, finish.rune, .32);
  }
  tileColor(x, z) {
    const variation = (x * 7 + z * 13 + x * z * 3) % 11;
    return this.tile.clone().multiplyScalar(.78 + variation * .023 + ((x + z) % 2) * .085);
  }
  border(group, x, z, width, height) {
    const { mesh, stone, cap, ink, band, rune } = this;
    const corner = (x === 0 || x === width - 1) && (z === 0 || z === height - 1);
    const beacon = (x + z) % 4 === 0;
    mesh(group, 'box', stone, 0, .16, 0, .99, .41, .99);
    mesh(group, 'round', cap, 0, .38, 0, .986, .16, .986);
    // The same profile is turned towards the outside on each of four edges.
    group.rotation.y = z === 0 ? Math.PI : z === height - 1 ? 0 : x === 0 ? -Math.PI / 2 : Math.PI / 2;
    mesh(group, 'box', band, 0, .45, -.42, .99, .065, .07, false);
    mesh(group, 'box', ink, 0, -.155, .51, 1, .74, .09, false);
    mesh(group, 'box', this.aether, 0, -.08, .56, .96, .052, .04, false);
    if (corner || beacon) {
      mesh(group, 'round', stone, 0, .49, 0, .95, .19, .92);
      mesh(group, 'box', band, 0, .594, 0, .57, .055, .57, false).rotation.y = Math.PI / 4;
      mesh(group, 'box', ink, 0, .62, 0, .46, .055, .46, false).rotation.y = Math.PI / 4;
      mesh(group, 'crystal', rune, 0, .67, 0, .22, .16, .22, false);
      mesh(group, 'box', band, 0, -.1, .58, .15, .84, .055, false);
    } else {
      mesh(group, 'box', ink, 0, .459, .05, .66, .02, .12, false);
      mesh(group, 'box', band, 0, .468, .05, .4, .02, .05, false);
    }
  }
  pillar(group, x, z) {
    const { mesh, mat, stone, cap, band, rune, ink } = this;
    const engraved = (x + z) % 4 === 0;
    mesh(group, 'round', ink, 0, .105, 0, .94, .17, .94);
    mesh(group, 'round', stone, 0, .43, 0, .82, .68, .82);
    mesh(group, 'box', band, 0, .678, 0, .87, .057, .87, false);
    mesh(group, 'round', cap, 0, .77, 0, .96, .16, .96);
    if (engraved) {
      mesh(group, 'box', stone, 0, .853, 0, .46, .026, .46, false).rotation.y = Math.PI / 4;
      mesh(group, 'box', cap, 0, .865, 0, .32, .03, .32, false).rotation.y = Math.PI / 4;
      mesh(group, 'box', rune, 0, .415, .42, .14, .14, .036, false).rotation.z = Math.PI / 4;
    }
    if (this.world === 'ruins' && (x + z) % 6 === 0) {
      mesh(group, 'crystal', this.aether, -.08, .95, 0, .13, .21, .13, false).rotation.z = .21;
      mesh(group, 'crystal', this.aether, .12, .91, .07, .09, .15, .09, false).rotation.z = -.4;
    } else if (this.world === 'forge' && engraved) {
      for (const i of [-1, 0, 1]) mesh(group, 'box', rune, i * .16, .89, 0, .064, .032, .42, false);
    } else if (this.world === 'abyss' && engraved) {
      for (const i of [-1, 0, 1]) mesh(group, 'crystal', this.aether, i * .17, .95, -.1, .13, i ? .22 : .38, .13, false).rotation.z = -i * .43;
    } else if (this.world === 'garden' && engraved) {
      mesh(group, 'rock', mat(0x639044), .12, .91, -.08, .48, .2, .39);
      mesh(group, 'rock', mat(0x94ba55), -.19, .97, .1, .3, .15, .28);
      mesh(group, 'rock', mat(0xed8091), .09, 1.12, .11, .16, .13, .15);
    } else if (this.world === 'storm' && engraved) {
      mesh(group, 'cylinder', band, 0, 1, 0, .12, .39, .12);
      mesh(group, 'ring', band, 0, 1.09, 0, .24, .24, .24, false).rotation.x = Math.PI / 2;
      mesh(group, 'rock', rune, 0, 1.28, 0, .135);
    } else if (this.world === 'frost' && engraved) {
      mesh(group, 'round', mat(0xbad3e2), 0, .87, 0, .91, .08, .86);
      mesh(group, 'crystal', this.aether, -.16, 1.04, 0, .14, .32, .15, false).rotation.z = .24;
    }
  }
  crate() {
    const { mesh, mat } = this;
    const group = new THREE.Group();
    const wood = mat(0x703d34), slat = mat(0x985a39), trim = mat(0xc38a52);
    mesh(group, 'round', wood, 0, .355, 0, .82, .69, .82);
    for (const sign of [-1, 1]) {
      mesh(group, 'box', slat, sign * .185, .708, 0, .35, .064, .71, false);
      mesh(group, 'box', trim, 0, .73, sign * .375, .85, .065, .098, false);
      mesh(group, 'box', slat, sign * .35, .38, .414, .097, .66, .045, false);
      mesh(group, 'box', slat, .414, .38, sign * .35, .045, .66, .097, false);
    }
    mesh(group, 'box', trim, 0, .759, 0, .94, .048, .118, false).rotation.y = -.74;
    mesh(group, 'box', trim, 0, .38, .431, .78, .098, .045, false).rotation.z = .7;
    return group;
  }

  // The exposed reef and distant fragments are decorative and never enter
  // the collision grid. Their highest point is below the playable plane.
  underside(parent, width, height, blocks) {
    const { mesh, ink, aether } = this;
    const scale = Math.max(width, height) / 15;
    for (let i = 0; i < width + height; i++) {
      const row = i < width;
      const x = row ? i - (width - 1) * .5 : width / 2 - .27;
      const z = row ? height / 2 - .27 : (i - width) - (height - 1) * .5;
      const length = .72 + .76 * (.5 + .5 * Math.sin(i * 17));
      const host = blocks?.get(row ? `${i},${height-1}` : `${width-1},${i-width}`);
      if (blocks && !host) continue;
      const rock = mesh(parent, 'rock', ink, x, -1.19, z, .78, length * .86, .64, false);
      rock.rotation.y = i;
      host?.attach(rock);
      if (i % 4 === 1) {
        const crystal = mesh(parent, 'crystal', aether, x, -1.64, z, .23, length + .094, .23, false);
        host?.attach(crystal);
      }
    }
    for (let i = 0; i < 60; i++) {
      const a = i * 2.39996;
      const radius = scale * (10.6 + i % 8);
      const size = i % 9 === 0 ? .66 : .04 + (i % 6) * .052;
      const x = Math.cos(a) * radius, z = Math.sin(a) * radius;
      mesh(parent, 'rock', ink, x, -3 - (i % 5) * .37, z, size, size * 1.55, size, false).rotation.set(a, a * 2, 0);
    }
    for (const [x, z, size] of [[-13, 3, 1], [10, -10, .86], [-8, 11, .56], [15.4, -2, .7]]) {
      const island = new THREE.Group();
      island.position.set(x * scale, -4, z * scale);
      island.scale.setScalar(size);
      island.rotation.y = (size - .72) * 4.4 - .36;
      parent.add(island);
      mesh(island, 'rock', ink, 0, -.85, 0, 1.28, 1.85, 1.21, false);
      mesh(island, 'rock', ink, -.91, -.26, .51, .68, .91, .63, false);
      mesh(island, 'rock', ink, .71, -.94, .69, .58, 1.02, .69, false);
      if (this.world === 'ruins' || this.world === 'storm') {
        for (const side of [-1, 1]) {
          mesh(island, 'box', ink, side * .63, 1.1, 0, .44, 2.36, .51, false);
          mesh(island, 'box', aether, side * .63, 2.25, 0, .55, .07, .58, false);
        }
        mesh(island, 'box', ink, 0, 2.48, 0, 2.24, .39, .69, false);
        mesh(island, 'crystal', aether, 0, 1.55, 0, .22, .52, .22, false);
      } else if (this.world === 'garden') {
        for (const side of [-1, 0, 1]) {
          mesh(island, 'box', ink, side * .6, .96, 0, .18, 1.31, .18, false);
          mesh(island, 'rock', aether, side * .6, side ? 1.42 : 2.22, 0, .65, .73, .66, false);
        }
      } else {
        for (const side of [-1, 0, 1]) {
          mesh(island, 'crystal', aether, side * .54, .91, 0, .41, side ? 1.04 : 2.23, .39, false).rotation.z = -side * .29;
        }
      }
    }
  }
}
