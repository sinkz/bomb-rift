import * as THREE from 'three';

// A branch is a six-sided tapered surface. The four beacons and every tile
// of a chain reaction share this geometry, material and draw call.
const eruption = `
attribute vec3 origin;
attribute vec4 cycle;
uniform float clock;
uniform float motion;
uniform float rush;
varying vec4 dye;
void main() {
  float style = cycle.x;
  float age = cycle.y;
  float seed = cycle.z;
  float branch = cycle.w;
  float satellite = step(.5, branch);
  float h = position.y + .5;
  float angle = seed + branch * 2.0944;
  vec2 dir = vec2(sin(angle), cos(angle));
  float sustain = 1.0 - smoothstep(.23, .97, age);
  float height = (.82 + .24 * sin(seed * 3.0) + .27 * (1.0 - satellite));
  height *= (.56 + .44 * smoothstep(.0, .21, age)) * sustain;
  float radius = (.42 - .21 * satellite) * (1.0 - age * .52);
  float flicker = sin(angle * 4.0 + h * 5.0 - clock * 15.0) * motion;
  float bend = satellite * (.26 + h * .15) + flicker * h * .105;
  float fade = (1.0 - smoothstep(.26, .94, age)) * (.97 - .18 * satellite);
  vec3 core = vec3(1.9, .89, .18), tip = vec3(1.3, .067, .013);
  if (style == 1.0) {
    core = vec3(.4, 1.6, 1.8);
    tip = vec3(.02, .19, 1.45);
  } else if (style == 2.0) {
    // Ruins: fluted bell flares.
    core = vec3(1.42, .73, .36);
    tip = vec3(.64, .12, 1.59);
    radius *= 1.15 - .44 * sin(h * 5.6);
    bend = satellite * (.24 + .14 * h);
  } else if (style == 3.0) {
    // Forge: arcing jets and a narrow yellow core.
    height *= 1.28;
    radius *= .88 + .34 * sin(h * 3.14);
    core = vec3(1.95, .55, .046);
    tip = vec3(1.3, .018, .035);
    bend += h * h * .156;
  } else if (style == 4.0) {
    // Abyss: an inward curling tide.
    core = vec3(.084, .56, 1.25);
    tip = vec3(.033, 1.71, 1.01);
    bend = sin(h * 4.82 - .83) * .21 + .18 * satellite;
    radius *= .89 + sin(h * 4.0) * .32;
  } else if (style == 5.0) {
    // Garden: buds doubling back toward the centre.
    core = vec3(.29, 1.05, .055);
    tip = vec3(1.74, .066, .29);
    bend = .385 * sin(h * 3.14) * satellite;
    radius *= .56 + 1.4 * smoothstep(.21, .71, h);
  } else if (style == 6.0) {
    // Storm: broken lightning strokes.
    core = vec3(1.81, .79, .08);
    tip = vec3(.7, 1.16, 1.98);
    height *= 1.48;
    bend = .19 * satellite + cos(h * 18.85) * .133;
    radius *= .42;
  } else if (style == 7.0) {
    // Frost: splayed facets.
    core = vec3(.03, .42, 1.54);
    tip = vec3(.63, 1.58, 1.63);
    height *= 1.27;
    bend = satellite * (.15 + h * .41);
    radius *= .84;
  } else if (style == 8.0) {
    height = (.85 + rush * .28 - satellite * .31) * (1.0 + flicker * .103);
    radius = .218 - .083 * satellite;
    bend = .108 * satellite + h * .097 * flicker;
    tip = mix(tip, vec3(.11, 1.42, 1.1), rush);
  } else if (style == 9.0) {
    core = vec3(.72, .86, 1.8);
    tip = vec3(.57, .07, 1.62);
  }
  height *= .57 + .43 * motion;
  vec3 p = origin + vec3(position.x * radius, h * height, position.z * radius);
  p.xz += dir * bend;
  float shade = .92 + .22 * normal.x - .14 * normal.z;
  dye = vec4(mix(core, tip, smoothstep(.12, .85, h)) * shade, fade);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

function spikes(capacity) {
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.ConeGeometry(1, 1, 6, 6, true));
  for (const [name, size] of [['origin', 3], ['cycle', 4]]) {
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size);
    geometry.setAttribute(name, attr.setUsage(THREE.DynamicDrawUsage));
  }
  geometry.instanceCount = 0;
  return geometry;
}

function makeTrail() {
  const material = new THREE.ShaderMaterial({
    uniforms: { progress: { value: 0 }, reward: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 v;
      void main() {
        v = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 v;
      uniform float progress;
      uniform float reward;
      void main() {
        float k = (1.0 - progress) * (.13 + .87 * v.x);
        float d = abs(v.y * 2.0 - 1.0);
        float edge = 1.0 - smoothstep(.018, .069, abs(d - .79 * k));
        float line = 1.0 - smoothstep(.0, .28 * k + .014, d);
        float core = 1.0 - smoothstep(.0, .65 * k + .02, d);
        float ends = smoothstep(.0, .19, v.x) * (1.0 - smoothstep(.88, 1.0, v.x));
        vec3 color = mix(vec3(.046, .91, .76), vec3(1.37, .92, .42), reward * edge);
        gl_FragColor = vec4(color * (.88 + .72 * line), ends * (line + edge + core * .32) * (1.0 - progress));
      }`,
  });
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(), material);
  trail.rotation.order = 'YXZ';
  trail.rotation.x = -Math.PI / 2;
  trail.renderOrder = 5;
  trail.visible = false;
  return trail;
}

export class ImpactFX {
  constructor(parent) {
    const material = new THREE.ShaderMaterial({
      uniforms: { clock: { value: 0 }, motion: { value: 1 }, rush: { value: 0 } },
      vertexShader: eruption, fragmentShader: 'varying vec4 dye; void main(){gl_FragColor=dye;}',
      transparent: true, depthWrite: false,
    });
    this.mesh = new THREE.Mesh(spikes(128), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.trail = makeTrail();
    parent.add(this.mesh, this.trail);
    this.beacons = [];
    this.birth = new WeakMap();
  }
  handle(scene, event) {
    const { type, color, x, z } = event;
    if (type === 'arena' || type === 'arenaReshape') this.trail.visible = false;
    if (type === 'dash') {
      const trail = this.trail;
      const [sx, sz] = scene.at(event.fromX, event.fromZ), [ex, ez] = scene.at(x, z);
      trail.visible = !scene.reducedMotion;
      trail.position.set((sx + ex) / 2, .14, (sz + ez) / 2);
      trail.rotation.y = Math.atan2(sz - ez, ex - sx);
      trail.scale.set(Math.hypot(ex - sx, ez - sz) + .57, .83, 1);
      trail.material.uniforms.progress.value = 0;
      trail.material.uniforms.reward.value = 0;
      scene.burst(event.fromX, event.fromZ, 0x52e7e2, 6, 1.36);
      scene.pulse(x, z, 0x66ffd2, .72, .37);
    }
    if (type === 'perfectDash') {
      this.trail.material.uniforms.reward.value = 1;
      scene.skillAura = { color, life: .85 };
      scene.shock(x, z, color, 1.25);
      scene.impactLight(x, z, color, 13, 4);
      scene.burst(x, z, color, 12, 2.4, { geo: 'crystal', gravity: 4, spread: .64 });
    }
    if (type === 'frenzyStart' || type === 'frenzyEnd' || type === 'synergy') {
      const inward = type !== 'frenzyEnd';
      scene.skillAura = { color, life: 1.22 };
      scene.pulse(x, z, color, 1.93, .7, 0, inward);
      scene.burst(x, z, color, 15, 2.1, { geo: 'crystal', y: .7, gravity: 2, spread: .86 });
      if (inward && !scene.reducedMotion) scene.pulse(x, z, 0x68efd0, 1.57, .52, .38);
    }
    if (type === 'frenzyWave' && !scene.reducedMotion && scene.quality) {
      scene.burst((scene.game.width - 1) / 2, -.21, color, 11, 2.1, { y: 1.83, gravity: 4, spread: 1.3 });
    }
    if (type === 'bossStagger' && event.parry) {
      scene.shock(x, z, 0x6ef9e1, 1.68);
      scene.burst(x, z, 0x8effd9, 18, 3.6, { geo: 'crystal', y: 1.78, spread: 1.06 });
    }
  }
  frame(scene, dt) {
    const { game, reducedMotion } = scene;
    const trail = this.trail;
    if (trail.visible) {
      const t = trail.material.uniforms.progress;
      t.value += dt / .32;
      trail.visible = t.value < 1 && !reducedMotion;
    }
    const uniforms = this.mesh.material.uniforms;
    if (!reducedMotion) uniforms.clock.value += dt;
    uniforms.motion.value = Number(!reducedMotion);
    uniforms.rush.value = Number(!!game.frenzy);

    // Damage is resolved once, on contact. Collapse before the next cast
    // even when the simulation retains the old flame for a full second.
    let total = this.beacons.length;
    for (const flame of game.flames) if (flame.effect !== 'snare') total += flame.cells.length;
    const copies = reducedMotion ? 1 : scene.quality ? 4 : 2;
    if (total * copies > this.mesh.geometry.attributes.cycle.count) {
      this.mesh.geometry.dispose();
      this.mesh.geometry = spikes(2 ** Math.ceil(Math.log2(total * copies)));
    }
    const { origin, cycle } = this.mesh.geometry.attributes;
    let n = 0;
    const emit = (x, y, z, style, age) => {
      const seed = 4.517 * x + 2.164 * z;
      for (let branch = 0; branch < copies; branch++) {
        origin.setXYZ(n, x, y, z);
        cycle.setXYZW(n++, style, age, seed, branch);
      }
    };
    for (const beacon of this.beacons) emit(beacon.x, 1.32, beacon.z, 8, 0);
    for (const flame of game.flames) {
      if (flame.effect === 'snare') continue;
      if (!this.birth.has(flame)) this.birth.set(flame, flame.life);
      const age = (this.birth.get(flame) - flame.life) / .34;
      if (age >= .94) continue;
      const style = flame.enemy ? 2 + (flame.motif ?? game.stage.worldIndex) : flame.timer != null ? 9 : flame.fire === 'azure' ? 1 : 0;
      for (const cell of flame.cells) {
        const [x, z] = scene.at(cell.x, cell.z);
        emit(x, .055, z, style, age);
      }
    }
    this.mesh.geometry.instanceCount = n;
    for (const attr of [origin, cycle]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, n * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
}
