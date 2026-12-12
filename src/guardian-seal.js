import * as THREE from 'three';
import { encounterCast } from './battle-signals.js';

const vertex = `
varying vec2 v;
void main() {
  v = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const fragment = `
uniform vec3 tint;
uniform float clock;
uniform float phase;
uniform float spokes;
uniform float casting;
uniform float exposed;
uniform float strong;
uniform float progress;
varying vec2 v;
float ring(float x, float w) {
  float aa = max(.004, fwidth(x) * .7);
  return 1.0 - smoothstep(w - aa, w + aa, abs(x));
}
void main() {
  float r = length(v);
  float angle = atan(v.y, v.x) / 6.2831853;
  float d = abs(fract((angle + clock) * spokes + .5) - .5);
  float slice = 1.0 - smoothstep(.36, .40, d);
  float rim = ring(r - .755, .011);
  float brackets = ring(r - .86, .019) * slice;
  float gems = ring(abs(r - .86) + d * .51 - .068, .017);
  float teeth = ring(r - .75, .047) * ring(d, .032);
  float fraction = fract(.25 - angle);
  float timer = ring(r - .929, .027) * step(fraction, progress);
  float arrows = exposed * ring(d * .42 + .688 - r, .026) * slice;
  float needle = casting * ring(r - (.57 + progress * .135), .017);
  float disc = max(.0, 1.0 - r * r);
  float lines = max(max(max(rim, brackets), gems), max(teeth * phase, needle));
  vec3 border = mix(tint, vec3(.26, 1.0, .77), exposed);
  vec3 spark = mix(border, vec3(1.0, .43, .13), casting);
  vec3 color = vec3(.018, .016, .052) * disc + lines * border * (.80 + .44 * strong);
  color += timer * spark * 1.25 + arrows * border;
  float mask = clamp((lines + timer + arrows) * .98 + disc * .46, 0.0, 1.0);
  gl_FragColor = vec4(color, mask);
}`;

// The outer arc fills amber while the guardian winds up. It drains in mint
// only during a real opening: stagger, parry or the damage bonus on recovery.
export class GuardianSeal {
  constructor(parent) {
    this.uniforms = {
      tint: { value: new THREE.Color() }, clock: { value: 0 }, phase: { value: 0 },
      spokes: { value: 8 }, casting: { value: 0 }, exposed: { value: 0 },
      strong: { value: 0 }, progress: { value: 0 },
    };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: vertex, fragmentShader: fragment,
      transparent: true, depthWrite: false,
    }));
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.visible = false;
    this.mesh.renderOrder = 1;
    parent.add(this.mesh);
    this.recovery = 0;
  }
  update(scene, dt, warning = encounterCast(scene.game)) {
    const { game } = scene, boss = game.finale;
    const actor = boss && scene.objects.get(boss.id);
    this.mesh.visible = !!actor;
    if (this.actor !== actor) { this.actor = actor; this.recovery = 0; }
    if (!actor) return;
    const opening = Math.max(boss.stagger || 0, boss.exposed ? boss.recovery || 0 : 0);
    this.recovery = opening ? Math.max(opening, this.recovery) : 0;
    const u = this.uniforms;
    const phase = boss.phase || 1;
    u.tint.value.set(boss.champion ? 0xffaf39 : game.biome.color);
    u.phase.value = (phase - 1) * .5;
    u.spokes.value = boss.champion ? 5 : [8, 6, 4, 10, 12, 6][game.stage.worldIndex] || 8;
    u.strong.value = Number(!!warning?.signature || phase === 3);
    u.exposed.value = Number(opening > 0);
    // A follow-up can already be charging while bonus damage still applies.
    // Match the HUD clock and keep the inward mint arrows for that overlap.
    u.casting.value = Number(!!warning && !boss.stagger && warning.damage !== 0);
    u.progress.value = u.casting.value ? THREE.MathUtils.clamp(1 - warning.timer / warning.duration, 0, 1)
      : opening ? opening / this.recovery : 0;
    if (!scene.reducedMotion) u.clock.value += dt * (opening ? -.038 : warning ? .10 : .024);
    this.mesh.position.set(actor.position.x, .052, actor.position.z);
    if (warning?.slam?.jump) {
      const [x,z]=scene.at(warning.slam.from.x,warning.slam.from.z);
      this.mesh.position.set(x,.052,z);
    }
    this.mesh.scale.setScalar(boss.champion ? 3.19 : 3.94 + phase * .11);
  }
}
