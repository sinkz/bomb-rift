import * as THREE from 'three';
import { enamel, ribbon } from './spark-finish.js';
import { makeGear, equipSpark } from './spark-gear.js';
import { installSpark, sampleSpark } from './spark-model.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .71, flatShading: true });
const luminous = new THREE.MeshBasicMaterial({ vertexColors: true });

// Batch by joint instead of by swatch. A creature can have many colours and
// still cost one draw per moving piece. Clones share this geometry and paint.
export function mergeParts(group, mainMaterial = paint) {
  const buckets = new Map();
  group.traverse(part => {
    if (!part.isMesh) return;
    const material = part.material;
    const lit = material.emissiveIntensity >= .8;
    const joint = part.name + (lit ? '-glow' : '');
    if (!buckets.has(joint)) buckets.set(joint, { lit, pieces: [] });
    part.updateMatrix();
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geometry.applyMatrix4(part.matrix);
    const color = material.color.clone().add(material.emissive.clone().multiplyScalar(material.emissiveIntensity * .48));
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    buckets.get(joint).pieces.push(geometry);
  });
  group.clear();
  for (const [name, { lit, pieces }] of buckets) {
    const combined = mergeGeometries(pieces, false);
    pieces.forEach(piece => piece.dispose());
    const object = new THREE.Mesh(combined, lit ? luminous : mainMaterial);
    object.name = name;
    object.castShadow = object.receiveShadow = !lit;
    group.add(object);
  }
  return group;
}

// A ward is a broken band of small shields below the visor. Its silhouette
// remains distinct from the white locating rings and from an active aura.
function ward() {
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `
      varying vec2 v;
      void main(){
        v = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 v;
      void main(){
        vec2 p = vec2(abs(fract(v.x * 6.0) - .5) * 2.0, v.y);
        float d = max(max(p.x - .80, p.y - .92 + .13 * p.x), .31 * p.x + .085 - p.y);
        float line = 1.0 - smoothstep(.045, .097, abs(d));
        float star = 1.0 - smoothstep(.139, .19, p.x * .69 + abs(p.y - .52));
        float alpha = (line * .82 + star * .86 + .17) * (1.0 - smoothstep(.02, .069, d));
        gl_FragColor = vec4(vec3(.025, .91, .64) + star * .5, alpha);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.64, .54, .49, 36, 1, true), material);
  mesh.position.y = .405;
  mesh.visible = false;
  mesh.renderOrder = 6;
  return mesh;
}

export function makeSpark(mesh, mat, asset) {
  const root = new THREE.Group();
  const group = (parent, x = 0, y = 0, z = 0) => {
    const piece = new THREE.Group();
    piece.position.set(x, y, z);
    parent.add(piece);
    return piece;
  };
  const ring = mesh(root, 'ring', mat(0xffc180, 0xff9441, 1.65).clone(), 0, .04, 0, .44, .44, .44, false);
  ring.rotation.x = Math.PI / 2;
  const body = group(root);
  const shield = ward();
  root.add(shield);
  if (asset) {
    root.userData.pose={body,ring,shield};
    installSpark(root,asset);
    return root;
  }
  const ivory = mat(0xe0cfb2), dark = mat(0x190e28), red = mat(0xf03115);
  const gold = mat(0xff9e21), leather = mat(0x5a2d26), white = mat(0xffffff);
  const lacquer=enamel(paint.clone());
  const suit=enamel(paint.clone());
  suit.color.set(0xf67f2e);
  const jacket = group(body, 0, .45);
  mesh(jacket, 'shell', white, 0, 0, 0, .52, .49, .49);
  const belt = group(body, 0, .33);
  mesh(belt, 'round', leather, 0, 0, 0, .54, .126, .50);
  mesh(belt, 'round', gold, 0, 0, .25, .17, .15, .052);
  mesh(belt, 'round', dark, 0, 0, .28, .09, .082, .022);
  mesh(belt, 'shell', red, 0, .34, 0, .68, .205, .59);
  mesh(belt, 'round', mat(0x922232), 0, .294, .273, .53, .047, .052);
  mesh(belt,'shell',red,0,.298,.085,.632,.147,.472).rotation.z=-.12;
  mesh(belt,'shell',mat(0xfc6d22),-.034,.341,.291,.48,.043,.048).rotation.z=-.12;
  const hands = [], boots = [];
  for (const sign of [-1, 1]) {
    mesh(jacket, 'shell', white, sign * .307, .088, 0, .23, .25, .28);
    const hand = group(body, sign * .365, .423, 0);
    mesh(hand, 'round', leather, 0, .024, 0, .22, .096, .245);
    mesh(hand, 'shell', ivory, sign * .016, -.086, .042, .233, .235, .263);
    mesh(hand, 'shell', ivory, -sign * .082, -.039, .128, .12, .145, .127);
    mesh(hand,'round',gold,0,.044,0,.23,.037,.253);
    mesh(belt,'round',leather,sign*.185,.173,.202,.046,.192,.06).rotation.z=-sign*.19;
    hands.push(mergeParts(hand));
    const boot = group(body, sign * .154, .164, .048);
    mesh(boot, 'shell', white, 0, 0, 0, .264, .235, .379);
    mergeParts(boot,suit);
    mesh(boot, 'round', dark, 0, -.105, 0, .262, .066, .361);
    boots.push(boot);
  }
  mergeParts(belt);
  mergeParts(jacket, suit);

  const head = group(body, 0, 1.03, 0);
  const helmet = group(head);
  mesh(helmet, 'shell', ivory, 0, 0, 0, .895, .763, .792);
  mesh(helmet, 'shell', mat(0xffe9c0), 0, -.028, .282, .79, .557, .312);
  mesh(helmet, 'shell', dark, 0, -.036, .344, .722, .468, .234);
  mesh(helmet, 'shell', mat(0xffae69, 0xfaa269, .21), 0, -.043, .386, .602, .364, .19);
  const eyes = group(head, 0, -.032, .484);
  for (const sign of [-1, 1]) {
    mesh(helmet, 'cylinder', dark, sign * .411, -.04, .007, .172, .13, .172).rotation.z = Math.PI / 2;
    mesh(helmet, 'cylinder', gold, sign * .45, -.04, .007, .147, .126, .147).rotation.z = Math.PI / 2;
    mesh(helmet, 'cylinder', leather, sign * .512, -.04, .007, .088, .013, .088).rotation.z = Math.PI / 2;
    mesh(helmet,'cylinder',gold,sign*.521,-.04,.007,.061,.021,.061).rotation.z=Math.PI/2;
    mesh(helmet,'shell',gold,sign*.344,-.025,.362,.049,.31,.122);
    mesh(helmet,'round',leather,sign*.141,.028,-.388,.04,.125,.024);
    mesh(helmet,'round',gold,sign*.141,.03,-.402,.02,.075,.011);
    mesh(eyes, 'round', dark, sign * .124, -.019, 0, .068, .182, .03);
    mesh(eyes, 'round', white, sign*.124-.013,.022,.018,.021,.031,.008);
    mesh(eyes, 'box', dark, sign * .148, .09, 0, .145, .041, .025).rotation.z = sign * .33;
  }
  mesh(helmet,'shell',mat(0xfff7e8),-.167,.342,.146,.237,.034,.098).rotation.x=-.23;
  mesh(helmet,'shell',mat(0xf8ead6),.055,.34,.16,.074,.032,.079).rotation.x=-.23;
  mergeParts(helmet);
  mergeParts(eyes);
  const antenna = group(head, -.125, .332, -.034);
  mesh(antenna, 'cylinder', gold, 0, .028, 0, .102, .083, .102);
  mesh(antenna, 'cylinder', leather, 0, .128, 0, .037, .196, .037);
  mesh(antenna, 'sphere', gold, 0, .246, 0, .099);
  mesh(antenna, 'sphere', white, -.034, .296, .067, .028);
  mergeParts(antenna);

  const knot = group(body, -.237, .679, -.173);
  mesh(knot,'shell',red,0,0,-.048,.179,.146,.234);
  mergeParts(knot);
  const tails=[ribbon(knot,-1),ribbon(knot,1)];
  lacquer.fog=suit.fog=false;
  const gear=makeGear(body,boots,mesh,mat,mergeParts);
  body.traverse(part=>{ if (part.material===paint) part.material=lacquer; });
  root.userData.pose = { body, suit, gear, hands, boots, head, eyes, antenna, knot, tails, gait: 0, speed: 0, ring, shield };
  equipSpark(root,{outfit:'ember'});
  return root;
}

const damp = THREE.MathUtils.damp;
export function animateSpark(root, game, action, time, dt, reduced) {
  const pose = root.userData.pose;
  const p = game.player;
  equipSpark(root,p);
  const walking = game.active && p.moveCooldown > .015;
  pose.speed = reduced ? 0 : damp(pose.speed, walking ? 1 : 0, 20, dt);
  const speed = pose.speed;
  pose.gait += speed * Math.PI * dt / Math.max(.1, p.step);
  const stride = Math.sin(pose.gait) * speed;
  const walkLift = Math.abs(Math.cos(pose.gait)) * speed;
  const breath = reduced ? 0 : Math.sin(time * 3.7);
  const phase = action && !reduced ? Math.min(1, action.age / action.duration) : 1;
  const kick = phase === 1 ? 0 : Math.sin(Math.PI * phase ** .69);
  const motion = kind => action?.kind === kind ? kick : 0;
  const dash = motion('dash'), bomb = motion('bomb'), hurt = motion('hurt'), level = motion('skill');
  const block=motion('blocked');
  const dead = game.phase === 'dead';
  const turn = Math.atan2(p.facing[0], p.facing[1]);
  const delta = turn - root.rotation.y;
  root.rotation.y = reduced ? turn : root.rotation.y + Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 27));
  const { body, head, eyes, antenna, knot, tails } = pose;
  const lean = speed * .108 + dash * .52 + bomb * .26 - hurt * .23;
  // Displace only the visual joint. Hitbox, walking and dash all stay grid-true.
  const dx=action?.dx || 0,dz=action?.dz || 0;
  const recoil=(hurt*.24 + block*.10)/Math.max(1,Math.hypot(dx,dz));
  const cos=Math.cos(root.rotation.y),sin=Math.sin(root.rotation.y);
  body.position.x=(dx*cos-dz*sin)*recoil;
  body.position.z=(dx*sin+dz*cos)*recoil;
  pose.suit.emissive.setRGB(hurt*1.12,block*.64+hurt*.078,block*.94+hurt*.087);
  pose.ring.scale.setScalar(.446 + (p.invincible > 0 && !reduced ? Math.sin(time * 8) * .047 : 0));
  pose.shield.visible = !!p.ward;
  pose.shield.rotation.y = -root.rotation.y + (reduced ? 0 : time * .57);
  if (pose.native) {
    body.position.y=level*((action?.lift ?? .196)-.196);
    sampleSpark(pose,reduced ? 0 : time,reduced ? null : action,dt,dead && !reduced);
    return;
  }
  body.rotation.z = reduced ? 0 : damp(body.rotation.z, dead ? -1.24 : stride * .055 - hurt * .23, 15, dt);
  body.rotation.x = lean;
  body.position.y=(dead ? -.12 : .01)+walkLift*.061+level*(action?.lift ?? .21)+breath*.009+hurt*.105;
  body.scale.set(1 + .085 * kick, 1 - .108 * kick + level * .14, 1 + .085 * kick);
  head.rotation.x = -.34 - lean * .58 + breath * .023 + walkLift * .052;
  head.rotation.z = -stride * .043 + hurt * .15;
  head.rotation.y = reduced ? 0 : .11 * (1 - speed) * Math.sin(time * 1.6);
  antenna.rotation.z = .39 + stride * .22 + breath * .055;
  antenna.rotation.x = -.12 - dash * .8 - walkLift * .32 + hurt * .58;
  eyes.scale.y = reduced ? 1 : Math.min(1, .088 + Math.abs((time + .6) % 3.4 - 1.7) * 14);
  if (hurt) eyes.scale.y*=1-.81*hurt;
  knot.rotation.y = 1.42 - speed * .57 - dash * .72 + .055 * breath + stride * .15;
  knot.rotation.z = .26 + breath * .064 - speed * .31 - dash * .48;
  knot.rotation.x = -.2 + speed * .44 + dash * .49 + breath * .08;
  for (const tail of tails) tail.userData.wave(reduced ? 0 : time,speed,dash);
  pose.boots.forEach((boot, i) => {
    const k = i ? -stride : stride;
    boot.position.z = .048 + k * .149 - dash * .095;
    boot.position.y = .164 + Math.max(0, k) * .093;
    boot.rotation.x = k * .4;
  });
  pose.hands.forEach((hand, i) => {
    const sign = i ? 1 : -1;
    hand.position.z = sign * stride * .115 + bomb * .235 - dash * .214;
    hand.position.y = .423 + level * .453 + (bomb + hurt) * .125;
    hand.rotation.z = sign * (kick * .48 + Math.abs(stride) * .17);
    hand.rotation.x = -sign * stride * .5 - bomb * .48 + dash * .52;
  });
}
