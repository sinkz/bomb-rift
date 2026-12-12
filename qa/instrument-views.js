// Inspection stage using the same rig, materials and beat clock as gameplay.
import * as THREE from 'three';
import { loadBossLibrary } from '../src/boss-models.js';
import { fitGuardian } from '../src/encounter-art.js';
import { SOLOS, soloPose } from '../src/solo-score.js';

const names = ['morthos', 'vulkar', 'nyxara', 'briarok', 'fulgra', 'nivor'];
const sources = Object.fromEntries(names.map(key => [key,
  '/guardian-review/' + key + '-manual-' + (key === 'morthos' ? 'v2' : 'v1') + '.glb']));
const vec = (x, y, z) => new THREE.Vector3(x, y, z);

export async function makeInspector(resolution) {
  const assets = await loadBossLibrary(sources);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  renderer.setSize(resolution, resolution, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x25223c);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 36);
  const light = (color, power, x, y, z) => {
    const l = new THREE.DirectionalLight(color, power);
    scene.add(l);
    l.position.set(x, y, z);
    return l;
  };
  const rim = light(0xffab68, 4, 2.5, 1.3, -2.5);
  light(0xfff1da, 2.43, -3, 4, 4);
  light(0xcbe7ff, .86, 3, .6, 3);
  scene.add(new THREE.HemisphereLight(0xf0faff, 0x9165a9, 1.11));
  const stage = new THREE.Group();
  scene.add(stage);
  const hero = vec(90, 90, 90);
  let previous, actor;
  return function draw({index, beat = 1.4, yaw = 0, pitch = 10, center = [0, 1.68, .1], extent = 3.8, soft = false}) {
    const world = Object.keys(SOLOS)[index];
    if (previous !== index) {
      if (actor) actor.dispose();
      previous = index;
      actor = assets.create(world);
      fitGuardian(actor, hero, true);
      actor.root.scale.setScalar(1 / actor.model.scale.x);
      stage.add(actor.root);
      rim.color.setHex(SOLOS[world].color);
    }
    actor.update(0, {solo: beat < 0 ? null : soloPose(world, beat * 60 / SOLOS[world].bpm), reducedMotion: soft});
    stage.rotation.set(pitch * Math.PI / 180, yaw * Math.PI / 180, 0);
    const view = vec(...center).applyQuaternion(stage.quaternion);
    camera.position.set(view.x, view.y, view.z + 12);
    camera.left = camera.bottom = -extent;
    camera.right = camera.top = extent;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  };
}
