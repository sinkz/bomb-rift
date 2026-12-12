import * as THREE from 'three';
import { perfectTiming } from './frenzy.js';

const FORM = { strike: 0, signature: 1, web: 2, passage: 3, frenzy: 4, bomb: 5, echo: 6, charge: 7, solo: 8, forecast:9, response:10 };
const TINT = [0xff3b51, 0xff318b, 0x6cc6ff, 0x71e8cf, 0xff503e, 0xff942c, 0xb487ff, 0xff6532, 0xff2647, 0xffc955, 0xff315a].map(hex => new THREE.Color(hex));
const vertex = `
attribute vec3 tile;
attribute vec4 signal;
attribute vec4 edges;
attribute vec3 tint;
attribute vec2 direction;
varying vec2 v;
varying vec4 cue;
varying vec4 sides;
varying vec3 hue;
varying vec2 dir;
void main() {
  v = position.xy * 2.0;
  cue = signal;
  sides = edges;
  hue = tint;
  dir = direction;
  vec3 p = vec3(position.x, 0.0, -position.y) + tile;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

// The peril has a solid perimeter even at the first frame. Its centre fills
// in with simulation time, not wall time or hit-stop. A mint double chevron
// appears only when dashing through this mark can earn the perfect reward.
const fragment = `
varying vec2 v;
varying vec4 cue;
varying vec4 sides;
varying vec3 hue;
varying vec2 dir;
float line(float x, float width) {
  return 1.0 - smoothstep(width - .025, width + .025, abs(x));
}
void main() {
  float form = cue.x, done = cue.y;
  float windowOpen = cue.z, overlap = cue.w;
  vec2 d = abs(v);
  float distance = max(d.x, d.y);
  float diamond = d.x + d.y;
  vec2 exterior = vec2(v.x < 0.0 ? sides.x : sides.y, v.y < 0.0 ? sides.z : sides.w);
  float edge = max(d.x * exterior.x, d.y * exterior.y);
  float rim = line(edge - .885, .057);
  float frame = rim + line(edge - .74, .026) * step(.52, min(d.x, d.y));
  float fill = 1.0 - smoothstep(done * .78, done * .78 + .095, distance);
  float urgent = smoothstep(.65, 1.0, done);
  float mark = line(diamond - (.66 - .46 * done), .048);
  vec3 ink = vec3(1.0, .44, .17);
  float glow = .50;
  float alpha = .23 + fill * .30 + urgent * .14;
  if (form == 1.0) {
    mark += line(diamond - .63, .035);
    ink = vec3(1.0, .57, .86);
  } else if (form == 2.0) {
    mark = line(d.x - d.y, .055) + line(length(v) - .51, .034);
    ink = vec3(.48, .94, 1.0);
  } else if (form == 3.0) {
    // A non-damaging arena change is intentionally hollow and dashed.
    mark = line(diamond - .51, .055);
    frame *= 1.0 - step(.33, min(d.x, d.y)) * step(min(d.x, d.y), .58);
    ink = vec3(.28, 1.0, .91);
    alpha = .12;
    glow = .36;
  } else if (form == 4.0) {
    mark = line(abs(d.x - d.y) - .14, .048) * (1.0 - step(.54, distance));
  } else if (form == 5.0 || form == 6.0) {
    // Friendly colour is a forecast, not a claim of immunity to self damage.
    frame *= .34 + .51 * step(.53, min(d.x, d.y));
    alpha = .065 + .16 * fill + urgent * .14;
    mark = line(length(v) - (.51 - .26 * done), .043);
    ink = form == 5.0 ? vec3(1.0, .65, .22) : vec3(.74, .53, 1.0);
    glow = .40;
  } else if (form == 7.0) {
    float forward = dot(v, dir);
    float side = abs(dot(v, vec2(-dir.y, dir.x)));
    mark = line(forward + side - .33, .086) * (1.0 - step(.53, side));
    alpha *= .78;
  } else if (form == 8.0) {
    float meter = 1.0 - step(.52, d.y);
    mark = line(d.x, .086) * meter + line(d.x-.295, .084) * (1.0-step(.29, d.y));
    ink = vec3(1., .73, .48);
    alpha += .09;
  } else if (form >= 9.0) {
    // II is the same glyph before and after the downbeat. Only the
    // active second strike gets a solid border and countdown fill.
    mark = line(d.x - .195, .076) * (1. - smoothstep(.31, .38, d.y));
    ink = vec3(1., .85, .41);
    if (form == 9.0) {
      frame = line(distance - .80, .042) * step(.41, min(d.x,d.y));
      mark *= .68 + .24 * done;
      alpha = .063;
      urgent = 0.;
      glow = .6;
    }
  }
  float body = clamp(mark + frame, 0.0, 1.0);
  vec3 color = hue * (.48 + .27 * fill) + hue * glow * body;
  color = mix(color, ink, clamp(mark * .73 + rim * urgent * .75, 0.0, 1.0));
  alpha = mix(alpha, .98, body);
  if (windowOpen > .5) {
    // Keep the red perimeter and urgent fill after the dash. The strike
    // still exists until its timer elapses.
    float side = abs(dot(v, vec2(-dir.y, dir.x)));
    float arrow = abs(dot(v, dir) + side * .74 - .29);
    float arrows = line(arrow - .19, .091) * (1.0 - smoothstep(.4, .47, side));
    color = mix(hue * (.72 + .4 * frame) + ink * frame * .5, vec3(.033, 1.38, .79), arrows);
    alpha = max(alpha, arrows);
  }
  float corners = step(.66, d.x) * step(.66, d.y) * step(.8, distance);
  color += vec3(.72, .63, .34) * overlap * corners;
  alpha = max(alpha, overlap * corners);
  gl_FragColor = vec4(color, alpha * (1.0 - smoothstep(.95, .995, edge)));
}`;

export function telegraphCue(warning, dashCooldown = 0) {
  const { timer, duration } = warning;
  const form = warning.damage === 0 ? FORM.passage : warning.effect === 'snare' ? FORM.web
    : warning.response ? FORM.response : warning.solo ? FORM.solo : warning.signature ? FORM.signature : warning.frenzy ? FORM.frenzy : FORM.strike;
  const perfect = dashCooldown <= 0 && perfectTiming(warning);
  return { form, done: duration ? THREE.MathUtils.clamp(1 - timer / duration, 0, 1) : 1, perfect };
}

function makeTiles(count) {
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry());
  for (const [name, size] of Object.entries({ tile: 3, signal: 4, tint: 3, edges: 4, direction: 2 })) {
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size);
    geo.setAttribute(name, attr.setUsage(THREE.DynamicDrawUsage));
  }
  geo.instanceCount = 0;
  return geo;
}

// Each cell can have one visible clock. If patterns cross, the one that
// damages first wins and lights the corners. A harmless rite never masks it.
export class TelegraphField {
  constructor(parent) {
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment,
      transparent: true, depthWrite: false,
    });
    this.mesh = new THREE.Mesh(makeTiles(1), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
    parent.add(this.mesh);
    this.cells = new Map();
    this.progress = new WeakMap();
  }
  add(mark, cells, form, done, timer, perfect = false, direction = null) {
    for (const { x, z } of cells) {
      const key = z * this.width + x;
      const prev = this.cells.get(key);
      const rank = form === FORM.forecast ? 4 : form === FORM.passage ? 3 : form === FORM.web ? 2 : form === FORM.echo ? 1 : 0;
      const prior = prev && (prev.rank < rank || (prev.rank === rank && prev.timer <= timer));
      if (prior) {
        if (rank === 0) prev.overlap = true;
        continue;
      }
      this.cells.set(key, { x, z, mark, form, done, timer, rank, perfect, direction, overlap: prev?.rank === 0 });
    }
  }
  update(scene) {
    const { game } = scene;
    this.width = game.width;
    this.cells.clear();
    for (const warning of game.warnings) {
      const { form, done, perfect } = telegraphCue(warning, game.player.dashCooldown);
      this.add(warning, warning.cells, form, done, warning.timer, perfect, game.player.facing);
      if (warning.reply) this.add(warning.reply,warning.reply.cells,FORM.forecast,done,warning.timer+warning.reply.duration);
      const stage = done > .88 ? 2 : done > .5 ? 1 : 0;
      if (stage > (this.progress.get(warning) || 0)) {
        this.progress.set(warning, stage);
        if (scene.quality && !scene.reducedMotion)
          for (const cell of warning.cells.slice(0, stage === 2 ? 7 : 4))
            scene.burst(cell.x, cell.z, TINT[form], stage + 1, stage === 2 ? 1.4 : .8);
      }
    }
    for (const bomb of game.bombs) if (bomb.fuse < 1.3)
      this.add(bomb, game.blastCells(bomb), FORM.bomb, 1 - bomb.fuse / 1.3, bomb.fuse);
    for (const echo of game.echoes)
      this.add(echo, echo.cells, FORM.echo, 1 - echo.timer / .85, echo.timer);
    for (const enemy of game.enemies) if (enemy.windup > 0)
      this.add(enemy, enemy.chargeCells, FORM.charge, 1 - enemy.windup / (game.round < 4 ? 1.1 : .8), enemy.windup, false, enemy.chargeDir);

    const count = this.cells.size;
    this.mesh.visible = count > 0;
    if (count > this.mesh.geometry.attributes.tile.count) {
      this.mesh.geometry.dispose();
      this.mesh.geometry = makeTiles(Math.max(count, game.width * game.height));
    }
    this.mesh.geometry.instanceCount = count;
    if (!count) return;
    const attrs = this.mesh.geometry.attributes;
    let i = 0;
    for (const [key, cell] of this.cells) {
      const { x, z, form, mark, direction } = cell;
      const [wx, wz] = scene.at(x, z);
      const top = game.tile(x, z);
      attrs.tile.setXYZ(i, wx, top === 1 ? .91 : top === 2 ? .797 : .061, wz);
      attrs.signal.setXYZW(i, form, cell.done, +cell.perfect, +cell.overlap);
      attrs.direction.setXY(i, direction?.[0] || 0, -(direction?.[1] || 0));
      TINT[form].toArray(attrs.tint.array, i * 3);
      attrs.edges.setXYZW(i,
        Number(!x || this.cells.get(key - 1)?.mark !== mark),
        Number(x === game.width - 1 || this.cells.get(key + 1)?.mark !== mark),
        Number(this.cells.get(key + this.width)?.mark !== mark),
        Number(this.cells.get(key - this.width)?.mark !== mark));
      i++;
    }
    for (const attr of Object.values(attrs)) if (attr.isInstancedBufferAttribute) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, count * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
}
