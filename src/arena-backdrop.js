import * as THREE from 'three';

// All three layers share one small, repeatable noise map. Keeping its random
// sequence private means decorative changes never consume a gameplay roll.
function noiseTexture() {
  const data = new Uint8Array(128 * 128);
  let seed = 5234;
  for (let i = 0; i < data.length; i++) {
    seed = seed * 16807 % 2147483647;
    data[i] = seed & 255;
  }
  const noise = new THREE.DataTexture(data, 128, 128, THREE.RedFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = noise.minFilter = THREE.LinearFilter;
  noise.needsUpdate = true;
  return noise;
}

const uvVertex = `
varying vec2 v;
void main() {
  v = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const common = `
varying vec2 v;
uniform sampler2D grain;
uniform float time;
uniform float rush;
uniform vec3 tint;
uniform vec3 rim;
float band(float edge, float value, float width) {
  float aa = max(fwidth(value), 0.0001);
  return 1.0 - smoothstep(width - aa * .5, width + aa * .5, abs(value - edge));
}
float clouds(vec2 p) {
  float a = texture2D(grain, p).r;
  float b = texture2D(grain, p * 2.37 + .1).r;
  float c = texture2D(grain, p * 5.61).r;
  return a * .55 + b * .30 + c * .15;
}
`;

// Draw at the far plane after opaque geometry so the playable board can
// reject the background fragments early. No extra render target or camera.
const sky = `
uniform float aspect;
uniform vec3 night;
uniform float detail;
float stars(vec2 p) {
  vec2 cell = floor(p);
  vec3 h = fract(cell.xyx * vec3(.1031, .1030, .0973));
  h += dot(h, h.yzx + 33.33);
  h = fract((h.xxy + h.yzz) * h.zyx);
  vec2 d = abs(fract(p) - .14 - h.xy * .72);
  float r = h.z * h.z;
  float pulse = .72 + .28 * sin(time * (1.2 + h.x) + h.y * 30.0);
  float core = 1.0 - smoothstep(.0, .02 + r * .055, length(d));
  float rays = max(0.0, 1.0 - min(d.x, d.y) * 46.0)
             * max(0.0, 1.0 - max(d.x, d.y) * 5.2);
  return (core * .58 + rays * step(.94, r) * .72) * pulse * r * step(.65, h.z);
}
void main() {
  vec2 p = v * vec2(aspect, 1.0);
  vec2 drift = vec2(.00014, -.00008) * time;
  vec2 uv = p * .016 + vec2(.23, .64);
  float warp = clouds(uv * 1.25 + drift);
  float fog = clouds(uv * 1.83 + vec2(.008 * warp, .01 * warp) - drift);
  float veil = 1.0 - smoothstep(.05, .92, abs(p.y - p.x * .29 + (warp - .51) * 1.45));
  vec3 color = night * .7 + vec3(.0024, .0032, .009);
  color += mix(rim, tint, smoothstep(.25, .66, warp)) * (.014 + .14 * veil) * fog * fog;
  color += tint * (.012 + rush * .05) * max(0.0, 1.25 - length(p));
  if (detail > .5) {
    float wisp = pow(max(0.0, clouds(uv * 5.2 + warp * .04 - drift) - .28), 2.0);
    color += rim * wisp * veil * fog * .085;
    color += (tint * .50 + .36) * stars(p * 11.0);
    color += (rim * .36 + .19) * stars(p * 28.0 + .72);
  }
  color *= 1.0 - .57 * smoothstep(.45, 2.15, length(p));
  gl_FragColor = vec4(color, 1.0);
}`;

// Broken dials and a slow travelling glint, etched into the plane beneath
// the island. During a frenzy the outer circuit takes the colour of the wave.
const orbit = `
uniform vec3 surge;
void main() {
  float r = length(v);
  float a = atan(v.y, v.x) / 6.2831853;
  float orbit = a + time * .006;
  float phase = fract(orbit * 12.0);
  float gap = smoothstep(.04, .07, phase) * (1.0 - smoothstep(.90, .94, phase));
  float tick = abs(fract(orbit * 144.0) - .5);
  float marked = step(.86, fract(orbit * 24.0));
  float d = abs(fract((a - time * .003) * 8.0 + .5) - .5);
  float diamond = abs(r - .819) + d * .45;
  float gold = band(.019, diamond, .0026) + band(.0, diamond, .007);
  float spokes = band(.0, tick, .099) * band(.752, r, .005 + .014 * marked);
  float ring = band(.772, r, .0018) + band(.715, r, .0013) * gap;
  float fragments = band(.831, r, .0016) * smoothstep(.08, .12, d)
    + band(.738, r, .004) * step(.50, phase);
  float sweep = pow(max(0.0, cos(a * 18.84956 - time * .52)), 10.0);
  float glow = exp(-abs(r - .739) * 18.0);
  vec3 hue = mix(tint, surge, rush);
  vec3 color = hue * ((.12 + .38 * sweep + .45 * rush) * ring +
    (.11 + .2 * sweep) * spokes + (.056 + .055 * rush) * glow);
  color += rim * fragments * (.095 + .15 * sweep);
  color += mix(vec3(.88, .48, .18), surge, rush) * gold * .56;
  gl_FragColor = vec4(color, 1.0);
}`;

// The portal is a real vertical surface in the arch. A short swirl displaces
// only its internal filaments, keeping the surrounding masonry still.
const gate = `
void main() {
  float r = length(v);
  float a = atan(v.y, v.x);
  float twist = a + 3.6 * r - time * .93;
  vec2 p = vec2(cos(twist), sin(twist)) * r;
  float n = clouds(p * .037 + .32);
  float stream = sin(twist * 4.0 + n * 5.0 + r * 3.4);
  float edge = exp(-abs(.94 - r) * 9.0);
  float filament = smoothstep(.48, .99, stream) * n * r;
  vec3 color = vec3(.006, .008, .026) + tint * (filament * .50 + edge * .80 + n * .12);
  color += rim * (edge * .46 + filament * .42);
  color += vec3(.2, 1.1, .96) * band(.952, r, .021);
  gl_FragColor = vec4(color, 1.0);
}`;

export class ArenaBackdrop {
  constructor(parent) {
    this.uniforms = {
      grain: { value: noiseTexture() }, night: { value: new THREE.Color() },
      tint: { value: new THREE.Color() }, rim: { value: new THREE.Color() },
      surge: { value: new THREE.Color() }, time: { value: 0 },
      aspect: { value: 1 }, detail: { value: 1 }, rush: { value: 0 },
    };
    const layer = (geometry, fragment, options = {}) => {
      const material = new THREE.ShaderMaterial({
        uniforms: this.uniforms, vertexShader: uvVertex, fragmentShader: common + fragment,
        ...options,
      });
      const object = new THREE.Mesh(geometry, material);
      parent.add(object);
      return object;
    };
    this.sky = layer(new THREE.PlaneGeometry(2, 2), sky, {
      depthWrite: false, vertexShader: `
        varying vec2 v;
        void main() {
          v = position.xy;
          gl_Position = vec4(position.xy, 1.0, 1.0);
        }`,
    });
    this.sky.frustumCulled = false;
    this.sky.renderOrder = 100;
    this.dial = layer(new THREE.RingGeometry(.40, 1, 144), orbit, {
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.dial.rotation.x = -Math.PI / 2;
    this.dial.position.y = -1.9;
    this.gate = layer(new THREE.CircleGeometry(1, 48), gate);
    this.gate.scale.setScalar(.91);
  }
  apply(style, { width, height }) {
    const u = this.uniforms;
    u.night.value.set(style.sky);
    u.tint.value.set(style.glow);
    u.rim.value.set(style.rim[0]);
    u.surge.value.set(style.glow);
    u.rush.value = 0;
    this.dial.scale.setScalar(Math.max(width, height) * .844);
    this.gate.position.set(0, 1.63, -height / 2 + .29);
  }
  update(dt, { reducedMotion, aspect, game, quality }) {
    const u = this.uniforms;
    u.aspect.value = aspect || 1;
    u.detail.value = quality ? 1 : 0;
    if (!reducedMotion) u.time.value += dt;
    if (game.frenzy) u.surge.value.set(game.frenzy.color);
    u.rush.value = reducedMotion ? Number(!!game.frenzy)
      : THREE.MathUtils.damp(u.rush.value, game.frenzy ? 1 : 0, 5, dt);
  }
}
