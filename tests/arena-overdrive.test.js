import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ArenaScene } from '../src/scene.js';
import { animateSpark } from '../src/arena-actors.js';
import { animateEnemy } from '../src/arena-monsters.js';
import { ArenaBackdrop } from '../src/arena-backdrop.js';
import { BossLibrary } from '../src/boss-models.js';
import { GuardianSeal } from '../src/guardian-seal.js';
import { ImpactFX } from '../src/impact-fx.js';
import { TelegraphField, telegraphCue } from '../src/telegraph-fx.js';
import { PERFECT_WINDOW } from '../src/frenzy.js';
import { fxFor } from '../src/biome-fx.js';

const factory = () => Object.assign(Object.create(ArenaScene.prototype), {
  enemyModels: new Map(), game: { width: 9, height: 7 },
});

function matrices(root) {
  const values = [];
  root.updateMatrixWorld(true);
  root.traverse(obj => values.push(...obj.matrixWorld.elements));
  assert(values.every(Number.isFinite));
  return values;
}

test('Faísca articulates independently, keeps his position and switches to a still ward when motion is reduced', () => {
  const player = { moveCooldown: .2, step: .18, facing: [1, 0], ward: 0 };
  const game = { player, active: true, phase: 'playing' };
  const hero = factory().makePlayer(), pose = hero.userData.pose;
  hero.position.set(3, 0, 5);
  animateSpark(hero, game, null, 0, .05, false);
  const walk = matrices(hero);
  assert(!pose.shield.visible);
  player.ward = 1;
  const action = { kind: 'dash', age: .08, duration: .3 };
  animateSpark(hero, game, action, .08, .08, false);
  const dash = matrices(hero);
  assert.notDeepEqual(walk, dash);
  assert(pose.shield.visible);
  assert(pose.body.rotation.x > .45);
  assert.notEqual(pose.boots[0].position.z, pose.boots[1].position.z);
  animateSpark(hero, game, action, .08, 0, false);
  assert.deepEqual(matrices(hero), dash);
  animateSpark(hero, game, action, 1, .2, true);
  const still = matrices(hero);
  animateSpark(hero, game, null, 11, .25, true);
  assert.deepEqual(matrices(hero), still);
  assert.deepEqual(hero.position.toArray(), [3, 0, 5]);
});

test('every horde rig has finite, independent walk and cast poses with shared geometry', () => {
  const view = factory();
  for (const type of ['slime', 'ember', 'beetle', 'weaver', 'wisp', 'mimic', 'oracle', 'spore', 'sentinel', 'boss']) {
    const first = view.makeEnemy(type), second = view.makeEnemy(type);
    const entity = { type, id: 32, awake: true, champion: true };
    const idle = matrices(second);
    assert.equal(first.children[0].geometry, second.children[0].geometry);
    animateEnemy(first, entity, true, .63, .16, false);
    assert.notDeepEqual(matrices(first), idle, type);
    animateEnemy(first, { ...entity, intent: 'cast' }, false, .8, .11, false);
    matrices(first);
    assert.deepEqual(matrices(second), idle);
    animateEnemy(first, entity, true, 1.1, .03, true);
    const still = matrices(first);
    animateEnemy(first, entity, true, 4.3, .11, true);
    assert.deepEqual(matrices(first), still);
  }
  const rune = view.makeAnchor('#c5a1ff');
  assert(rune.getObjectByName('rune-core'));
  assert(rune.getObjectByName('rune-ring-glow'));
  assert.equal(rune.children.length, 3);
});

test('the mint cue is enabled only for a rewarding, available dash in the exact final window', () => {
  const warning = Object.freeze({ duration: 2, timer: PERFECT_WINDOW });
  assert(telegraphCue(warning).perfect);
  assert(telegraphCue({ ...warning, signature: true }).perfect);
  assert(telegraphCue({ ...warning, frenzy: true }).perfect);
  assert(!telegraphCue(warning, .001).perfect);
  for (const mask of [{ timer: PERFECT_WINDOW + .001 }, { timer: 0 }, { perfect: true }, { damage: 0 }, { effect: 'snare' }])
    assert(!telegraphCue({ ...warning, ...mask }).perfect);
  assert.equal(telegraphCue({ duration: 2, timer: 1 }).done, .5);
});

test('the earliest damaging clock wins each crossing, with raised tiles and no writes to warnings', () => {
  const view = factory();
  const field = new TelegraphField(new THREE.Group());
  const cells = [{ x: 1, z: 2 }, { x: 2, z: 2 }, { x: 3, z: 2 }];
  const first = Object.freeze({ cells, duration: 1, timer: .28 });
  const harmless = Object.freeze({ cells, duration: 1, timer: .1, damage: 0 });
  const later = Object.freeze({ cells: [cells[0]], duration: 1, timer: .45 });
  Object.assign(view.game, {
    warnings: [harmless, later, first], player: { dashCooldown: 0, facing: [0, 1] },
    bombs: [], echoes: [], enemies: [], tile: x => x - 1,
  });
  field.update(view);
  const geo = field.mesh.geometry;
  assert.equal(geo.instanceCount, cells.length);
  assert.equal(field.cells.get(19).mark, first);
  assert.equal(geo.attributes.signal.getW(0), 1);
  assert.equal(geo.attributes.signal.getW(1), 0);
  assert.equal(geo.attributes.signal.getZ(2), 1);
  assert.equal(geo.attributes.direction.getY(0), -1);
  assert.equal(geo.attributes.edges.getY(0), 0);
  assert(geo.attributes.tile.getY(1) > .88);
  assert(geo.attributes.tile.getY(2) > .785);
  view.game.warnings = [];
  field.update(view);
  assert(!field.mesh.visible);
  assert.equal(geo.instanceCount, 0);
});

test('the guardian seal counts down a real opening, resets and follows the current rig', () => {
  const view = factory(), seal = new GuardianSeal(new THREE.Group());
  const actor = new THREE.Group();
  actor.position.set(2, 0, -1);
  const boss = { id: 9, phase: 2 };
  view.objects = new Map([[9, actor]]);
  Object.assign(view.game, { finale: boss, boss, stage: { worldIndex: 3 }, biome: { color: '#aadd77' },
    warnings: [{ bossId: 9, duration: 2, timer: 1.25, signature: true }] });
  seal.update(view, .1);
  const u = seal.uniforms;
  assert.equal(u.progress.value, .375);
  assert.equal(u.strong.value, 1);
  assert.equal(u.casting.value, 1);
  assert.equal(seal.mesh.position.x, 2);
  boss.stagger = 4;
  seal.update(view, .1);
  boss.stagger = 3;
  seal.update(view, .1);
  assert.equal(u.progress.value, .75);
  assert.equal(u.casting.value, 0);
  assert.equal(u.exposed.value, 1);
  boss.stagger = 0;
  view.game.warnings[0].damage = 0;
  seal.update(view, .1);
  assert.equal(u.exposed.value, 0);
  assert.equal(u.progress.value, 0);
  view.game.finale = null;
  seal.update(view, .1);
  assert(!seal.mesh.visible);
});

test('tile effects grow as a single batch, skip webs and leave no stale flames or trails', () => {
  const root = new THREE.Group(), fx = new ImpactFX(root), view = factory();
  view.quality = true;
  const cells = Array.from({ length: 50 }, (_, i) => ({ x: i % 9, z: Math.floor(i / 9) }));
  const flame = { life: .65, enemy: true, cells };
  Object.assign(view.game, { stage: { worldIndex: 5 }, flames: [flame, { ...flame, effect: 'snare' }] });
  fx.beacons.push({ x: 6, z: 1 });
  fx.frame(view, 1 / 60);
  const geometry = fx.mesh.geometry;
  assert.equal(geometry.instanceCount, 51 * 4);
  assert.equal(geometry.attributes.cycle.getX(4), 7);
  flame.life = .32;
  fx.frame(view, 1 / 60);
  assert.equal(fx.mesh.geometry, geometry);
  assert.equal(geometry.instanceCount, 4);
  Object.assign(view, { burst() {}, pulse() {}, shock() {}, impactLight() {} });
  const dash = { fromX: 1, fromZ: 3, x: 4, z: 3 };
  fx.handle(view, { type: 'dash', ...dash });
  fx.handle(view, { type: 'perfectDash', color: '#54f6dd', ...dash });
  assert(fx.trail.visible);
  assert.equal(fx.trail.material.uniforms.reward.value, 1);
  fx.frame(view, .36);
  assert(!fx.trail.visible);
  view.reducedMotion = true;
  fx.handle(view, { type: 'dash', ...dash });
  fx.frame(view, .16);
  assert.equal(geometry.instanceCount, 1);
  assert(!fx.trail.visible);
});

test('a rush can change the dial without moving a reduced-motion sky', () => {
  const sky = new ArenaBackdrop(new THREE.Group());
  const view = { aspect: 1.6, quality: false, reducedMotion: true, game: { frenzy: { color: '#65f0bd' } } };
  sky.apply(fxFor('ruins'), { width: 21, height: 19 });
  sky.update(.5, view);
  assert.equal(sky.uniforms.time.value, 0);
  assert.equal(sky.uniforms.detail.value, 0);
  assert.equal(sky.uniforms.rush.value, 1);
  sky.apply(fxFor('storm'), { width: 21, height: 19 });
  assert.equal(sky.uniforms.rush.value, 0);
  assert.equal(sky.gate.position.z, -19 / 2 + .29);
});

test('the real guardian rig transfers uneven frames to release, breaks charge and keeps the atlas tint isolated', async () => {
  const file = await readFile(new URL('../public/guardian-review/morthos-manual-v2.glb', import.meta.url));
  const gltf = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '');
  const library = new BossLibrary(new Map([['morthos', gltf]]));
  const arena = library.create('ruins'), atlas = library.create('ruins');
  const base = arena.surfaces.keys().next().value;
  const initial = atlas.surfaces.get(base).emissive.clone();
  arena.prepare(1.3, true);
  arena.update(.49, { casting: true, castTimer: .81 });
  assert.notEqual(arena.pose.rotation.x, 0);
  assert.notEqual(arena.surfaces.get(base), atlas.surfaces.get(base));
  assert.deepEqual(atlas.surfaces.get(base).emissive, initial);
  arena.update(.81, { casting: true, castTimer: 0 });
  assert.equal(arena.shot.name, arena.definition.attack);
  assert(Math.abs(arena.current.time / arena.current.getEffectiveTimeScale() - .125) < 1e-5);
  arena.impact();
  arena.update(.03, { recovery: 1.25 });
  assert(arena.impactTime > 0);
  arena.stagger(2);
  assert.equal(arena.windup, 0);
  assert.equal(arena.shot.remaining, 2);
  arena.update(.19, { reducedMotion: true });
  assert.equal(arena.pose.rotation.x, 0);
  const view = factory();
  Object.assign(view, { objects: new Map([[9, arena.root]]), pulses: [], fx: new THREE.Group(), impactLight() {} });
  view.game.boss = { id: 9, stagger: 4 };
  view.handleArenaLife({ type: 'bossSignature', id: 9, x: 3, z: 3, duration: 1.7, color: '#cc88ff' });
  assert.equal(view.pulses.length, 3);
  view.handleFrame({ type: 'bossStagger', id: 9 });
  assert.equal(view.signatureCharge, null);
  assert(view.pulses.every(p => p.delay === 0 && p.age >= p.duration));
  assert.equal(arena.shot.remaining, 4);
  arena.reset();
  assert.deepEqual(arena.surfaces.get(base).emissive, initial);
  arena.dispose(); atlas.dispose();
  assert.equal(arena.surfaces.size, 0);
});
