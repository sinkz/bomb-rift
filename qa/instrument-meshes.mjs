// Supply Blender's offline triangle checks with the meshes and matrices that
// Three.js actually draws. No duplicate performance model or baked motion.
import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BossLibrary, bossKeyFor } from '../src/boss-models.js';
import { fitGuardian } from '../src/encounter-art.js';
import { SOLOS, soloPose, barTime } from '../src/solo-score.js';

const [world, frequency, mode] = process.argv.slice(2);
assert(Object.hasOwn(SOLOS, world));
const fps = Number(frequency);
assert(Number.isFinite(fps) && fps > 0);
const key = bossKeyFor(world);
const version = key === 'morthos' ? 'v2' : 'v1';
const path = '../public/guardian-review/' + key + '-manual-' + version + '.glb';
const raw = await readFile(new URL(path, import.meta.url));
const file = await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), '');
const actor = new BossLibrary(new Map([[key, file]])).create(world);
fitGuardian(actor, new Vector3(), true);
const { root, arms } = actor.instrument;
actor.root.scale.setScalar(1 / actor.model.scale.x);
actor.update(0, { solo: soloPose(world, 0) });
const parts = {};
const inverse = new Matrix4();
const getters = new Map();
const decimal = x => Math.round(x * 1e6) / 1e6;

function snapshotGeometry(node, name) {
  const geometry = node.geometry;
  const {position, skinWeight, skinIndex} = geometry.attributes;
  const indices = geometry.index;
  const count = indices ? indices.count : position.count;
  const indexAt = i => indices ? indices.getX(i) : i;
  const ids = new Map();
  // Each painted chunk may contain several bones. Split by its actual
  // rigid binding so even the tips of fingers and claws are included.
  for (let i = 0; i < count; i += 3) {
    let group = name;
    let bone;
    if (node.isSkinnedMesh) {
      const skeleton = node.skeleton;
      bone = skinIndex.getX(indexAt(i));
      const joint = skeleton.bones[bone];
      group = 'body/' + joint.name;
      if (!getters.has(group)) getters.set(group, () => inverse.clone().multiply(joint.matrixWorld)
        .multiply(skeleton.boneInverses[bone]).multiply(node.bindMatrix));
    }
    const part = parts[group] ??= { xyz: [], tri: [] };
    const face = [];
    for (let j = 0; j < 3; j++) {
      const k = indexAt(i+j);
      if (node.isSkinnedMesh) {
        assert.equal(skinWeight.getX(k), 1);
        assert.equal(skinIndex.getX(k), bone);
      }
      const xyz = [position.getX(k), position.getY(k), position.getZ(k)].map(decimal);
      const identity = group + xyz.join('/');
      if (!ids.has(identity)) {
        ids.set(identity, part.xyz.length);
        part.xyz.push(xyz);
      }
      face.push(ids.get(identity));
    }
    if (new Set(face).size === 3) part.tri.push(face);
  }
}
actor.model.traverse(node => {
  if (!node.isSkinnedMesh || (node.name === 'guardian-ink') !== (mode === 'outline')) return;
  snapshotGeometry(node);
});
const limbs = new Map();
for (const arm of arms) for (const section of ['pad', 'upper', 'lower', 'hand'])
  limbs.set(arm[section], (arm.side < 0 ? 'L/' : 'R/') + section);
let id = 0;
root.traverse(node => {
  if (!node.isMesh) return;
  const name = limbs.get(node) || 'prop/' + node.name.slice(5) + '/' + id++;
  getters.set(name, () => inverse.clone().multiply(node.matrixWorld));
  snapshotGeometry(node, name);
});

const frames = [];
for (let i = -1; i < 4 * barTime(world) * fps; i++) {
  const time = Math.max(i, 0) / fps;
  actor.update(i > 0 ? 1/fps : 0, { solo: soloPose(world, time), reducedMotion: i < 0 });
  actor.root.updateMatrixWorld(true);
  inverse.copy(root.matrixWorld).invert();
  const matrices = {};
  for (const [name, read] of getters) matrices[name] = read().toArray().map(decimal);
  frames.push({ frame: i, matrices, toWorld: root.matrixWorld.toArray().map(decimal) });
}
process.stdout.write(JSON.stringify({ key, parts, frames }));
actor.dispose();
