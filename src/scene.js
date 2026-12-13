import * as THREE from 'three';
import { setAttr } from './i18n.js';
import { ArenaBackdrop } from './arena-backdrop.js';
import { createZero, poseZero } from './story/cast.js';
import { sculptEnemy, animateEnemy } from './arena-monsters.js';
import { Horde, hordePose } from './horde-model.js';
import { ArenaScenery } from './arena-scenery.js';
import { TelegraphField } from './telegraph-fx.js';
import { GuardianSeal } from './guardian-seal.js';
import { encounterCast } from './battle-signals.js';
import { ARENA_RITES } from './boss-mechanics.js';
import { ImpactFX } from './impact-fx.js';
import { PlatformFX } from './platform-fx.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeSpark, animateSpark, mergeParts } from './arena-actors.js';
import { relicById } from './campaign.js';
import { skillById } from './skills.js';
import { loadBossLibrary, rivalKeyFor } from './boss-models.js';
import { installSpark, loadSpark } from './spark-model.js';
import { enamel } from './spark-finish.js';
import { fitGuardian, arenaFinish } from './encounter-art.js';
import { SpellFX } from './spell-fx.js';
import { animateEncounter, poseEvent, resetGesture, retireChampion, fallChampion } from './encounter-motion.js';
import { soloPose, soloTime } from './solo-score.js';
import { InstrumentTrails } from './instrument-trails.js';
import { BiomeAtmosphere, fxFor, deathFx, PICKUP_FX, rarityFx } from './biome-fx.js';
import { ParticleField, SPRITE, SPRITE_FOR_GEO, rampFor, rampColor } from './particles.js';

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  round: new RoundedBoxGeometry(1, 1, 1, 1, .10),
  rock: new THREE.IcosahedronGeometry(1),
  shell: new RoundedBoxGeometry(1, 1, 1, 2, .336),
  sphere: new THREE.SphereGeometry(1, 16, 12),
  crystal: new THREE.OctahedronGeometry(1),
  cone: new THREE.ConeGeometry(1, 1, 5),
  ring: new THREE.TorusGeometry(1, .035, 6, 48),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 12),
  plane: new THREE.PlaneGeometry(1, 1),
};
// O toro antigo tinha raio 1 (diametro 2). No sprite, o anel fica em .72 do
// meio-lado, entao o plano precisa de 1/.36 para desenhar um anel do mesmo
// tamanho que as 39 chamadas de pulse() ja esperavam.
const RING_FIT = 2.78;
const materialCache = new Map();
function mat(color, emissive = 0, intensity = 0, metalness = 0) {
  if (color?.isColor) color = color.getHex();
  if (emissive?.isColor) emissive = emissive.getHex();
  const key = `${color}:${emissive}:${intensity}:${metalness}`;
  if (!materialCache.has(key)) materialCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: .76, metalness, emissive, emissiveIntensity: intensity, flatShading: true }));
  return materialCache.get(key);
}
function mesh(parent, geometry, material, x, y, z, sx = 1, sy = sx, sz = sx, shadow = true) {
  const m = new THREE.Mesh(G[geometry], material); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
  m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}


export class ArenaScene {
  constructor(container, game, { reducedMotion = false, bossSources, particleSources, heroSource, hordeSources } = {}) {
    this.container = container; this.game = game; this.reducedMotion = reducedMotion; this.time = 0; this.shake = 0;
    this.objects = new Map(); this.blocks = new Map(); this.pulses = [];
    this.cameraSpan = 10.7; this.targetSpan = 10.7; this.zoom = 1; this.cameraFocus = new THREE.Vector3();
    this.staticSlots = new Map(); this.enemyModels = new Map();
    this.quality = true; this.hitStop = 0; this.bossEntry = null; this.timers = []; this.extras = []; this.scorches = []; this.scorchCursor = 0; this.arenaSize = { width: 21, height: 19 };
    this.style = fxFor('ruins'); this.eventColor = new THREE.Color(0xffffff); this.heroSpark = 0;
    this.dummy = new THREE.Object3D(); this.zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
    this.retiredBoss = null; this.bossSources = bossSources; this.bossStatus = bossSources ? 'deferred' : 'procedural';
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x15141c);
    this.scene.fog = new THREE.FogExp2(0x15141c, .019);
    this.camera = new THREE.OrthographicCamera(-12, 12, 10, -10, .1, 100);
    this.camera.position.set(10, 19, 15); this.camera.lookAt(0, 0, 0);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.info.autoReset = false;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);
    setAttr(this.renderer.domElement, 'aria-label', 'Arena tridimensional de BOMB RIFT');
    this.renderer.domElement.setAttribute('role', 'img');
    this.composer = new EffectComposer(this.renderer);
    // The scene is drawn into the composer's HDR buffer, so canvas MSAA
    // alone only smooths the final full-screen quad. Match supported colour
    // and depth sample counts once, outside the frame loop.
    const gl=this.renderer.getContext();
    this.samples=[];
    if (this.renderer.extensions.has('EXT_color_buffer_float') ||
        this.renderer.extensions.has('EXT_color_buffer_half_float')) {
      const supported=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES) || [];
      const depth=supported(gl.DEPTH_COMPONENT24);
      this.samples=[...supported(gl.RGBA16F)].filter(n=>n>1 && n<=4 && depth.includes(n)).sort((a,b)=>b-a);
    }
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1024, 768), .36, .32, 1.24);
    this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
    this.hemi = new THREE.HemisphereLight(0xc5c4ff, 0x35262d, 1.7); this.scene.add(this.hemi);
    const sun = new THREE.DirectionalLight(0xffd5a4, 2.8); sun.position.set(-8, 16, 8); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 45 });
    sun.shadow.normalBias = .035; sun.shadow.bias = -.0005; this.scene.add(sun); this.sun = sun;
    const rim = new THREE.DirectionalLight(0x9572ff, 2.5); rim.position.set(5, 8, -9); this.scene.add(rim); this.rim = rim;
    // O antigo preenchimento fixo virou a luz reativa que acompanha o herói e pulsa nos impactos.
    const fill = new THREE.PointLight(0xff742f, 15, 11, 2); fill.position.set(-6, 3, 5); this.scene.add(fill); this.fill = fill;
    this.baseLight = { hemi: 1.7, sun: 2.8, rim: 2.5, fill: 15, rimColor: new THREE.Color(0x9572ff) };
    this.flashLight = new THREE.PointLight(0xffa04a, 0, 6, 2); this.scene.add(this.flashLight);
    this.static = new THREE.Group(); this.dynamic = new THREE.Group(); this.fx = new THREE.Group();
    this.scene.add(this.static, this.dynamic, this.fx);
    // Fica fora de this.fx de proposito: buildArena limpa aquele grupo inteiro.
    this.field = new ParticleField(this.scene, particleSources?.atlas);
    // O anel deita no chao, entao nao pode ser um ponto de Points: viraria um
    // disco virado para a camera. E um plano texturizado com o sprite assado.
    this.ringTexture = null;
    if (particleSources?.ring) {
      this.ringTexture = new THREE.TextureLoader().load(particleSources.ring);
      this.ringTexture.colorSpace = THREE.SRGBColorSpace;
      this.ringTexture.generateMipmaps = false;
      this.ringTexture.minFilter = THREE.LinearFilter;
    }
    this.playerMesh = this.makePlayer(); this.dynamic.add(this.playerMesh);
    this.heroReady=heroSource ? loadSpark(heroSource).then(asset=>{
      installSpark(this.playerMesh,asset);
      this.heroAsset=asset;
    }).catch(error=>console.warn('Faísca 3D indisponível, usando o modelo local.',error)) : Promise.resolve();
    this.horde=new Horde(this.dynamic,hordeSources);
    this.addAtmosphere(); this.buildArena();
    this.resizeObserver = new ResizeObserver(() => this.resize()); this.resizeObserver.observe(container); this.resize();
    this.bossesReady = Promise.resolve();
    if (game.active) this.prepareBoss();
  }
  prepareBoss() {
    if (!this.bossSources || this.game.zero) return this.bossesReady;
    const selected = () => this.game.zero?'zero':rivalKeyFor(this.game.biome.id,this.game.stage?.miniboss);
    const key = selected();
    this.bossStatus = 'loading';
    this.bossesReady = loadBossLibrary(this.bossSources, [key]).then(library => {
      if (key !== selected()) return;
      this.bossModels = library; this.bossStatus = 'ready';
      const boss = this.game.finale, previous = boss && this.objects.get(boss.id);
      if (previous && !previous.userData.actor) {
        const next = this.makeEnemy(boss.type,boss.variant);
        next.position.copy(previous.position); next.quaternion.copy(previous.quaternion);
        if (boss.attackIndex || boss.castTimer) next.userData.actor?.reset();
        this.dynamic.remove(previous); this.dynamic.add(next); this.objects.set(boss.id, next);
        this.warmGuardian(next);
      }
    }).catch(error => { if (key === selected()) this.bossStatus = 'fallback'; console.error('Falha ao carregar os guardiões:', error); });
    return this.bossesReady;
  }
  warmGuardian(model) {
    // Queue the GPU work during the entrance. Waiting for a rune or a wave
    // to become visible can stall the very downbeat a player needs to dodge.
    // Match the composer's linear render target and the arena's light count.
    const { renderer, camera, scene } = this;
    const target = renderer.getRenderTarget();
    const anchor = this.makeAnchor(ARENA_RITES[this.game.biome.id].color);
    // Instruments stay detached from the skeleton outside a performance.
    const instrument = model.userData.actor?.instrument?.root;
    try {
      renderer.setRenderTarget(this.composer.readBuffer);
      if (instrument) renderer.compile(instrument, camera, scene);
      for (const piece of [model, anchor, this.spells.waves.mesh, this.spells.exit.mesh, this.trails.mesh, this.seal.mesh,
        this.telegraphs.mesh, this.impacts.mesh, this.impacts.trail]) {
        renderer.compile(piece, camera, scene);
      }
    } finally {
      renderer.setRenderTarget(target);
    }
  }
  at(x, z) { return [x - (this.game.width - 1) / 2, z - (this.game.height - 1) / 2]; }
  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    // At most 4× at full HD. Avoid additional multisample storage on 4K
    // displays, unsupported GPUs or the low-quality preset.
    const pixels=w*h*this.renderer.getPixelRatio()**2;
    const samples=this.quality ? this.samples.find(n=>pixels*n<=8_400_000) || 0 : 0;
    for (const target of [this.composer.renderTarget1,this.composer.renderTarget2]) {
      if (target.samples===samples) continue;
      target.dispose();
      target.samples=samples;
    }
    this.renderer.setSize(w, h); this.composer.setSize(w, h);
    this.aspect = w / h;
    this.readSafeArea();
    this.frameCamera();
  }
  // The canvas fills the screen, but the HUD owns bands at its edges. Reading those
  // bands here lets the camera keep the board inside the free middle at full size,
  // instead of shrinking the canvas itself and wasting a third of the viewport.
  readSafeArea() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    // Measured from a hidden probe rather than read as a custom property: computed
    // custom properties keep their clamp() text, so only layout gives real pixels.
    const probe = document.querySelector('#safe-area');
    if (!probe) { this.safeArea = { top: 0, bottom: 0, left: 0, right: 0 }; return; }
    const box = probe.getBoundingClientRect(), own = this.container.getBoundingClientRect();
    // Never surrender more than a third of either axis, however tall the HUD grows.
    const clampY = v => Math.max(0, Math.min(v, h * .34)), clampX = v => Math.max(0, Math.min(v, w * .3));
    this.safeArea = { top: clampY(box.top - own.top), bottom: clampY(own.bottom - box.bottom), left: clampX(box.left - own.left), right: clampX(own.right - box.right) };
  }
  // Asymmetric ortho frustum: square pixels are preserved, the board is centred in
  // the safe band, and cameraSpan keeps meaning "half-height of the board window".
  frameCamera() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    const { top = 0, bottom = 0, left = 0, right = 0 } = this.safeArea || {};
    const safeH = Math.max(1, h - top - bottom), safeW = Math.max(1, w - left - right);
    // World units per pixel, chosen so the board fits the safe box on both axes.
    const unit = Math.max(2 * this.cameraSpan / safeH, 2 * this.cameraSpan * this.aspect / safeW);
    this.camera.top = unit * (safeH / 2 + top); this.camera.bottom = -unit * (safeH / 2 + bottom);
    this.camera.left = -unit * (safeW / 2 + left); this.camera.right = unit * (safeW / 2 + right);
    this.camera.updateProjectionMatrix();
    this.field?.setScale(this.camera, h, this.renderer.getPixelRatio());
  }
  adjustZoom(change) { this.zoom = THREE.MathUtils.clamp(this.zoom + change, .82, 1.48); }
  projectWorld(x, z, y = 1.5) {
    const [wx, wz] = this.at(x, z); const pos = new THREE.Vector3(wx, y, wz).project(this.camera);
    return { x: (pos.x * .5 + .5) * this.container.clientWidth, y: (-pos.y * .5 + .5) * this.container.clientHeight };
  }
  projectMesh(object, height) {
    const pos = object.position.clone(); pos.y += height; pos.project(this.camera);
    return { x: (pos.x * .5 + .5) * this.container.clientWidth, y: (-pos.y * .5 + .5) * this.container.clientHeight };
  }
  projectPlayer() { return this.projectMesh(this.playerMesh, 1.6); }
  projectEntity(entity) { const obj = this.objects.get(entity.id); return obj ? this.projectMesh(obj, obj.userData.labelHeight || 1.12) : this.projectWorld(entity.x, entity.z); }
  addAtmosphere() {
    this.atmosphere = new BiomeAtmosphere(this.scene);
    this.scenery = new ArenaScenery(mesh, mat);
    this.backdrop = new ArenaBackdrop(this.scene);
    this.telegraphs = new TelegraphField(this.scene);
    this.seal = new GuardianSeal(this.scene);
    this.impacts = new ImpactFX(this.scene);
    this.use(this.impacts);
    this.platform = new PlatformFX(this.scene);
    this.use(this.platform);
    this.spells = new SpellFX(this.scene);
    this.trails = new InstrumentTrails(this.scene);
    this.use(this.spells);
    // Marcas de queimado: um único InstancedMesh reciclado, sem alocação por explosão.
    this.scorchMarks = new THREE.InstancedMesh(G.box, new THREE.MeshBasicMaterial({ color: 0x0c0910, transparent: true, opacity: .3, depthWrite: false }), 26);
    this.scorchMarks.frustumCulled = false; this.scorchMarks.castShadow = false; this.scorchMarks.receiveShadow = false;
    for (let i = 0; i < this.scorchMarks.count; i++) this.scorchMarks.setMatrixAt(i, this.zeroMatrix);
    this.scene.add(this.scorchMarks);
  }
  applyAtmosphere() {
    const biome = this.game.biome, style = this.style = fxFor(biome.id);
    this.scene.background.set(style.sky); this.scene.fog.color.set(style.sky); this.scene.fog.density = style.fogDensity;
    this.hemi.color.set(style.hemi[0]); this.hemi.groundColor.set(style.hemi[1]);
    this.sun.color.set(style.sun[0]); this.rim.color.set(style.rim[0]); this.fill.color.set(style.glow);
    this.baseLight = { hemi: style.hemi[2], sun: style.sun[1], rim: style.rim[1], fill: 4.15, rimColor: new THREE.Color(style.rim[0]) };
    this.hemi.intensity = style.hemi[2]; this.sun.intensity = style.sun[1]; this.rim.intensity = style.rim[1];
    this.eventColor.set(style.event.flashColor);
    this.atmosphere.apply(style, { ...this.arenaSize, reducedMotion: this.reducedMotion, quality: this.quality });
    this.atmosphere.reduced = this.reducedMotion;
    this.container.style.setProperty('--biome-tint', '#' + new THREE.Color(biome.color).getHexString());
  }
  buildArena() {
    this.static.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
    this.staticSlots.clear();
    for (const child of [...this.static.children]) this.static.remove(child);
    this.objects.forEach(o => { o.userData.actor?.dispose(); this.dynamic.remove(o); }); this.objects.clear(); this.blocks.clear();
    this.horde.begin();
    if (this.retiredBoss) { this.retiredBoss.userData.actor.dispose(); this.retiredBoss = null; }
    if (this.fallenChampion) { this.fallenChampion.model.removeFromParent(); this.fallenChampion=null; }
    for (const pulse of this.pulses) pulse.mesh.material.dispose();
    this.fx.clear(); this.field.clear(); this.pulses = [];
    const biome = this.game.biome, WIDTH = this.game.width, HEIGHT = this.game.height;
    this.timers = [];
    this.arenaSize = { width: WIDTH, height: HEIGHT }; this.bossEntry = null; this.signatureCharge = null; this.hitStop = 0;
    for (const scorch of this.scorches) this.scorchMarks.setMatrixAt(scorch.slot, this.zeroMatrix);
    this.scorches = []; this.scorchMarks.instanceMatrix.needsUpdate = true;
    this.applyAtmosphere();
    this.scenery.apply(biome);
    this.backdrop.apply(this.style, this.arenaSize);
    this.platform.deck(this,G.box,mat);
    for (let z = 0; z < HEIGHT; z++) for (let x = 0; x < WIDTH; x++) {
      if (this.game.isVoid(x,z)) continue;
      const tile = this.game.grid[z][x], [px, pz] = this.at(x, z);
      if (tile === 1) {
        const border = x === 0 || z === 0 || x === WIDTH - 1 || z === HEIGHT - 1;
        const group = new THREE.Group(); group.position.set(px, 0, pz);
        if (border) this.scenery.border(group, x, z, WIDTH, HEIGHT);
        else this.scenery.pillar(group, x, z);
        this.static.add(group); this.blocks.set(`${x},${z}`, group);
      } else if (tile === 2) {
        const group = this.scenery.crate();
        if (x === this.game.cacheCell?.x && z === this.game.cacheCell?.z) { mesh(group, 'crystal', mat(0xffda8a, 0xffb340, 2), 0, 1.04, 0, .18, .25, .18); const seal = mesh(group, 'ring', mat(0xffdd88, 0xffab32, 1.5), 0, .06, 0, .49, .49, .49, false); seal.rotation.x = Math.PI / 2; } group.position.set(px, 0, pz); this.static.add(group); this.blocks.set(`${x},${z}`, group);
      }
    }
    this.scenery.underside(this.static, WIDTH, HEIGHT, this.blocks);
    this.impacts.beacons.length = 0;
    // Corner beacons stay on the outside of the rampart, clear of the spawn.
    for (const side of [-1, 1]) for (const end of [-1, 1])
      this.addTorch(side * (WIDTH / 2 + .29), end * (HEIGHT / 2 - 1.82));
    this.addPortal(biome.crystal);
    const [px, pz] = this.at(this.game.player.x, this.game.player.z); this.playerMesh.position.set(px, 0, pz);
    // The landing scene is an idle arena; time starts only after entering the rift.
    this.preview = new THREE.Group();
    if (this.game.phase === 'menu') {
      for (const [x, z] of [[5, 5], [9, 7]]) { const bomb = this.makeBomb(); const [bx, bz] = this.at(x, z); bomb.position.set(bx, 0, bz); this.preview.add(bomb); }
    }
    this.static.add(this.preview);
    this.batchScenery();
  }
  batchScenery() {
    this.static.updateMatrixWorld(true);
    const buckets = new Map();
    this.static.traverse(object => {
      if (!object.isMesh || object.isInstancedMesh) return;
      // Non-emissive flat stone and wood can share one batch per geometry.
      const m = object.material;
      const tintable = m.isMeshStandardMaterial && !m.map && !m.emissiveIntensity && !m.metalness && m.flatShading;
      const key = `${object.geometry.uuid}:${tintable ? 'tinted' : m.uuid}:${object.castShadow}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(object);
    });
    for (const [key, objects] of buckets) {
      const first = objects[0], tinted = key.includes(':tinted:');
      const batch = new THREE.InstancedMesh(first.geometry, tinted ? mat(0xffffff) : first.material, objects.length);
      batch.castShadow = first.castShadow; batch.receiveShadow = true;
      objects.forEach((object, index) => {
        batch.setMatrixAt(index, object.matrixWorld); object.visible = false;
        if (tinted) batch.setColorAt(index, object.material.color);
        this.staticSlots.set(object.uuid, { batch, index });
      });
      batch.instanceMatrix.needsUpdate = true; this.static.add(batch);
    }
  }
  removeBlock(block) {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    block.traverse(object => {
      const slot = this.staticSlots.get(object.uuid);
      if (slot) { slot.batch.setMatrixAt(slot.index, zero); slot.batch.instanceMatrix.needsUpdate = true; this.staticSlots.delete(object.uuid); }
    });
    this.static.remove(block);
  }
  mergeModel(group) { return mergeParts(group); }
  addTorch(x, z) {
    const group = new THREE.Group(); group.position.set(x, 0, z);
    mesh(group, 'round', this.scenery.stone, 0, .22, 0, .51, 1.88, .51);
    for (const y of [-.28, .87, 1.2]) mesh(group, 'box', this.scenery.band, 0, y, 0, .56, .084, .56, false);
    mesh(group, 'cylinder', this.scenery.ink, 0, 1.24, 0, .33, .18, .33);
    this.impacts.beacons.push({ x, z });
    const fire = new THREE.PointLight(0xff983f, 5, 4); fire.position.set(0, 1.8, 0); group.add(fire);
    this.static.add(group);
  }
  addPortal(color) {
    const group = new THREE.Group(); group.position.set(0, 1.5, -this.game.height / 2 + .3);
    mesh(group, 'round', this.scenery.stone, 0, -1.04, 0, 2.92, .35, 1.18);
    mesh(group, 'ring', this.scenery.band, 0, .13, 0, 1.09, 1.09, 1.09);
    mesh(group, 'ring', this.scenery.rune, 0, .13, 0, .93, .93, .93);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const x = Math.cos(angle) * 1.18, y = .13 + Math.sin(angle) * 1.18;
      mesh(group, 'round', this.scenery.stone, x, y, 0, .53, .4, .46).rotation.z = angle - Math.PI / 2;
      mesh(group, 'box', this.scenery.band, x, y, .23, .16, .16, .042, false).rotation.z = angle - Math.PI / 4;
      if (i % 3 === 0) mesh(group, 'crystal', this.scenery.rune, x, y, .28, .11, .15, .06, false);
    }
    const glow = new THREE.PointLight(color, 20, 7); glow.position.set(0, .2, .5); group.add(glow); this.static.add(group);
  }
  makePlayer() { return makeSpark(mesh,mat,this.heroAsset); }
  makeEnemy(type, variant = 'ruins') {
    if (type==='boss' && variant==='zero') {
      if (!this.zeroModel || this.heroAsset && !this.zeroModel.userData.body.userData.pose.native) this.zeroModel=createZero(this);
      this.zeroModel.rotation.set(0,0,0);
      return this.zeroModel;
    }
    const rival=type==='boss'||type==='sentinel' ? rivalKeyFor(variant,type==='sentinel') : null;
    if (rival && this.bossModels?.has(rival)) {
      const actor = this.bossModels.create(rival);
      fitGuardian(actor, this.playerMesh?.position || new THREE.Vector3(100,0,100), this.game?.stage?.kind !== 'chase');
      actor.play('Spawn', { priority: 20 });
      return actor.root;
    }
    const key = type === 'boss' || type === 'sentinel' ? type + ':' + variant : type;
    if (this.enemyModels.has(key)) return this.enemyModels.get(key).clone(true);
    const group = new THREE.Group();
    sculptEnemy(group, type, variant, mesh, mat);
    this.mergeModel(group);
    if (type === 'sentinel' || type === 'boss') {
      group.userData.labelHeight = type === 'sentinel' ? 3.4 : 3.8;
      const paint = group.children.find(o => o.material.isMeshStandardMaterial).material.clone();
      arenaFinish(paint, this.playerMesh?.position || new THREE.Vector3(100,0,100), group.userData.accent || 0xffbc74);
      group.children.forEach(o => { if (o.material.isMeshStandardMaterial) o.material = paint; });
    } else {
      const skin=enamel(group.children.find(o=>o.material.isMeshStandardMaterial).material.clone());
      skin.fog=false;
      if (type==='beetle' || type==='mimic') skin.flatShading=true;
      for (const part of group.children) if (part.material.isMeshStandardMaterial) part.material=skin;
    }
    this.enemyModels.set(key, group);
    return group.clone(true);
  }
  makeAnchor(color = 0x85efdc) {
    const key = 'rune:' + color;
    if (this.enemyModels.has(key)) return this.enemyModels.get(key).clone(true);
    const group = new THREE.Group(), base = mat(0x222139), brass = mat(0xd59635);
    const core = new THREE.Color(color);
    core.offsetHSL(0, 0, -.18);
    const jewel = mat(core, core, .29);
    const light = mat(color, color, 1.2);
    mesh(group, 'cylinder', base, 0, .123, 0, .419, .196, .419);
    mesh(group, 'cylinder', brass, 0, .199, 0, .438, .069, .438);
    mesh(group, 'cylinder', base, 0, .246, 0, .39, .048, .39);
    mesh(group, 'crystal', jewel, 0, .811, 0, .35, .50, .35).name = 'rune-core';
    for (const sign of [-1, 1]) {
      const band = mesh(group, 'ring', brass, 0, .81, 0, .41, .566, .41);
      band.rotation.y = sign * .785;
      band.name = 'rune-core';
      for (const side of [-1, 1])
        mesh(group, 'crystal', brass, side * .26, .315, sign * .26, .091, .142, .094);
    }
    const ring = mesh(group, 'ring', light, 0, .083, 0, .61, .61, .61);
    ring.rotation.x = Math.PI / 2;
    ring.name = 'rune-ring';
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * .5 * i;
      mesh(group, 'crystal', light, Math.cos(a) * .61, .095, Math.sin(a) * .61, .105, .157, .105).name = 'rune-ring';
    }
    this.mergeModel(group);
    this.enemyModels.set(key, group);
    return group.clone(true);
  }
  makeBomb() {
    const group = new THREE.Group();
    const blue = this.game?.player.fire === 'azure';
    mesh(group, 'sphere', mat(blue ? 0x22465b : 0x292935, blue ? 0x238bba : 0x371b10, .35, .35), 0, .32, 0, .31);
    if (this.game?.relics.includes('clock')) { mesh(group, 'cylinder', mat(0xe6b96e), 0, .35, .27, .20, .07, .20).rotation.x = Math.PI/2; mesh(group,'box',mat(0x201f2c),0,.39,.32,.025,.17,.04); mesh(group,'box',mat(0x201f2c),.05,.34,.32,.12,.025,.04); }
    mesh(group, 'cylinder', mat(0xb78b55), 0, .65, 0, .08, .15, .08);
    mesh(group, 'sphere', mat(0xffecae, 0xff8c22, 4), .03, .77, 0, .065);
    const ring = mesh(group, 'ring', mat(0xffac62, 0xff6622, 1.3), 0, .035, 0, .43, .43, .43, false); ring.rotation.x = Math.PI / 2;
    return group;
  }
  makePickup(type, value) {
    const group = new THREE.Group();
    if (type === 'scrap') {
      const metal=mat(0xd9a679,0xb77b3e,.25,.5);
      mesh(group,'cylinder',metal,0,.35,0,.2,.17,.2);
      for(let i=0;i<6;i++){const a=i*Math.PI/3;mesh(group,'box',metal,Math.cos(a)*.22,.35,Math.sin(a)*.22,.12,.14,.12);}
      mesh(group,'crystal',mat(0xffe0ac,0xdb9f5b,.7),0,.47,0,.075,.1,.075);
    } else if (type === 'cores') {
      const glow=mat(0xb0e3ff,0x68bdff,1.6);mesh(group,'crystal',glow,0,.5,0,.19,.32,.19);
      for(const angle of [.65,-.65])mesh(group,'ring',mat(0xdeb582),0,.5,0,.3,.3,.3,false).rotation.x=angle;
      mesh(group,'ring',glow,0,.06,0,.28,.28,.28,false).rotation.x=Math.PI/2;
    } else if (type === 'relic') {
      const color = new THREE.Color(relicById(value)?.color || '#ffdc89'); const material = mat(color.getHex(), color.getHex(), 1.6);
      mesh(group,'crystal',material,0,.6,0,.26,.36,.26);
      const ring = mesh(group,'ring',material,0,.07,0,.4,.4,.4,false); ring.rotation.x=Math.PI/2;
      const orbit = mesh(group,'ring',material,0,.6,0,.39,.39,.39,false); orbit.rotation.x=.6;
      mesh(group,'cylinder',mat(color.getHex(),color.getHex(),.6),0,.55,0,.018,1.1,.018,false);
    } else if (type === 'heart') {
      for (const s of [-1, 1]) mesh(group, 'sphere', mat(0xff7c92, 0xe93565, .6), s * .10, .42, 0, .15);
      mesh(group, 'crystal', mat(0xff7c92, 0xe93565, .6), 0, .32, 0, .2, .22, .14);
    } else {
      mesh(group, 'crystal', mat(0x85ffcb, 0x36eca8, 1.5), 0, .43, 0, .16, .29, .16);
      const ring = mesh(group, 'ring', mat(0x3e907b, 0x279e7e, .4), 0, .05, 0, .22, .22, .22, false); ring.rotation.x = Math.PI / 2;
    }
    return group;
  }
  ensureObject(id, factory, entity) {
    if (!this.objects.has(id)) {
      const obj = factory(); const [x, z] = this.at(entity.x, entity.z); obj.position.set(x, 0, z); this.dynamic.add(obj); this.objects.set(id, obj);
    }
    return this.objects.get(id);
  }
  // Destroços: a forma, a gravidade e a dispersão mudam por origem — gosma, ferro, cristal, madeira.
  burst(x, z, color, count = 12, force = 3, options) {
    if (this.reducedMotion) count = Math.min(4, count);
    else if (!this.quality) count = Math.max(2, Math.round(count * .6));
    const [px, pz] = this.at(x, z), { geo = 'box', size = 1, y = .35, gravity = 7, lift = 1, spread = 0 } = options || {};
    // A cor que a chamada ja passava vira o meio de uma rampa: branco-quente na
    // largada, a cor no meio, quase preto no fim. Nenhuma chamada existente muda.
    const ramp = rampFor(color?.isColor ? color.getHex() : color);
    const sprite = SPRITE_FOR_GEO[geo] ?? SPRITE.glow;
    const puff = geo === 'sphere';
    for (let i = 0; i < count; i++) {
      this.field.spawn({
        x: px + (Math.random() - .5) * spread, y, z: pz + (Math.random() - .5) * spread,
        vx: (Math.random() - .5) * force, vy: lift * (1 + Math.random() * force), vz: (Math.random() - .5) * force,
        g: gravity, drag: puff ? .95 : .3, age: 0, life: .5 + Math.random() * .5,
        size: (.17 + Math.random() * .14) * size * (puff ? 2.6 : 1),
        sprite, ramp, rot: Math.random() * 6.283, spin: (Math.random() - .5) * 7,
        gain: puff ? .5 : 1, swell: puff,
      });
    }
  }
  pulse(x, z, color, size = 2.1, duration = .5, delay = 0, implode = false) {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    if (this.ringTexture) { material.map = this.ringTexture; material.side = THREE.DoubleSide; }
    const fit = this.ringTexture ? RING_FIT : 1;
    const [wx, wz] = this.at(x, z), ring = new THREE.Mesh(this.ringTexture ? G.plane : G.ring, material);
    ring.rotation.x = Math.PI / 2; ring.position.set(wx, .07, wz); ring.scale.setScalar((implode ? .3 + size : .3) * fit); ring.visible = !delay; this.fx.add(ring);
    // A mesma rampa das particulas: o anel comeca branco-quente e esfria.
    const pulse = { mesh: ring, age: 0, duration, size, delay, implode, fit, ramp: rampFor(color?.isColor ? color.getHex() : color) };
    this.pulses.push(pulse);
    return pulse;
  }
  // Onda de choque: o anel rápido marca o ponto, o largo e atrasado devolve o peso do impacto.
  shock(x, z, color, size = 2.4, scorch = 0) {
    this.pulse(x, z, color, size, .42);
    if (!this.reducedMotion) this.pulse(x, z, color, size * 1.75, .8, .07);
    if (scorch) this.scorch(x, z, scorch);
  }
  scorch(x, z, scale = 1) {
    if (this.reducedMotion || !this.quality) return;
    const [wx, wz] = this.at(x, z), slot = this.scorchCursor = (this.scorchCursor + 1) % this.scorchMarks.count;
    this.scorches = this.scorches.filter(mark => mark.slot !== slot);
    this.scorches.push({ slot, x: wx, z: wz, age: 0, life: 2.2 + Math.random() * .6, scale: Math.min(1.5, .88 * scale) });
  }
  // Freeze-frame curto: só o tempo da cena para, a simulação segue no seu passo fixo.
  hit(seconds) { if (!this.reducedMotion) this.hitStop = Math.min(.13, Math.max(this.hitStop, seconds)); }
  // Agenda um efeito para daqui a alguns segundos. O relogio e o da cena, entao
  // pausa e hitStop seguram a coreografia junto com o resto.
  later(delay, fn) { this.timers.push({ delay, fn }); }
  runTimers(dt) {
    if (!this.timers.length) return;
    const due = [];
    for (const timer of this.timers) if ((timer.delay -= dt) <= 0) due.push(timer);
    if (due.length) this.timers = this.timers.filter(timer => timer.delay > 0);
    for (const timer of due) timer.fn();
  }
  impactLight(x, z, color, intensity, distance = 6, height = 1.2) {
    const [wx, wz] = this.at(x, z);
    this.flashLight.position.set(wx, Math.max(2.15, height), wz); this.flashLight.color.set(color);
    this.flashLight.distance = distance; this.flashLight.intensity = this.reducedMotion ? Math.min(10, intensity * .3) : intensity;
  }
  // Despacho. O corpo foi fatiado por assunto em 2026-09-11: eram 249 linhas
  // numa corrente de ~60 ifs, o pior metodo do projeto. As fatias mantem a
  // ordem original de execucao -- sao movimento de codigo, nao reescrita.
  handle(event) {
    this.handleFrame(event);
    this.handleCombat(event);
    this.handleGuardianEntry(event);
    this.handleAbilities(event);
    this.handleArenaLife(event);
    // Ponto de extensao: feature nova registra um modulo em vez de acrescentar
    // mais um if aqui dentro. Ver scene.use().
    for (const extra of this.extras) extra.handle(this, event);
  }
  // Injeta um modulo de efeitos. Ele recebe a cena e o evento, e nao precisa
  // ser conhecido por scene.js -- quem monta a cena decide o que entra.
  use(modulo) { if (modulo?.handle) this.extras.push(modulo); return this; }
  // Estado base da cena: arena, ator do guardiao e a pose do heroi.
  handleFrame(event) {
    if (['start','nextRound','boss','champion'].includes(event.type)) this.prepareBoss();
    if (event.type === 'arena') this.buildArena();
    if (this.signatureCharge && ['bossStagger','bossDefeated','bossFlee','bossPhase','bossImpact'].includes(event.type)) {
      for (const pulse of this.signatureCharge.rings) {
        pulse.delay = 0;
        pulse.age = pulse.duration;
      }
      this.signatureCharge = null;
    }
    this.animateBoss(event);
    if (event.type==='championDefeated') retireChampion(this,event);
    if (['boss','champion','slamLanded','bossTeleport','bossFlee'].includes(event.type)) poseEvent(this,event);
    if (['bomb','dash','hurt','blocked','skill'].includes(event.type)) {
      this.heroAction={kind:event.type,age:0,duration:event.type==='skill'?.65:event.type==='hurt'?.41:.3,
        dx:event.de ? event.x-event.de.x : 0, dz:event.de ? event.z-event.de.z : 0};
    }
    if (event.type === 'arena') { this.heroAction = null; this.skillAura = null; }
    if (event.type === 'start') { this.zoom = 1; this.pulse(this.game.player.x, this.game.player.z, 0xffd58b, 2, .9); }
  }
  // Explosao, coleta, dano e habilidade -- o que o jogador causa e sofre.
  handleCombat(event) {
    if (event.type === 'crate' || event.type === 'clear') {
      const block = this.blocks.get(`${event.x},${event.z}`); if (block) { this.removeBlock(block); this.blocks.delete(`${event.x},${event.z}`); }
      // Caixas viram tábuas e lascas, não cubos: peças chatas, giro alto e uma nuvem de pó por baixo.
      if (event.type === 'crate') { this.burst(event.x, event.z, 0xc18a58, 8, 2.6, { geo: 'round', size: 1.5, spread: .45 }); this.burst(event.x, event.z, 0x8a5f3f, 7, 2, { size: .8, gravity: 5, spread: .5 }); this.burst(event.x, event.z, 0xd8b78f, 5, 1.1, { geo: 'sphere', size: .7, gravity: 1.2, lift: .4, y: .2, spread: .7 }); }
    }
    if (event.type === 'explosion' || event.type === 'enemyExplosion' || event.type === 'echo') {
      const reach = event.cells.length;
      this.shake = this.reducedMotion ? 0 : Math.min(.36, .14 + reach * .011);
      const color = event.type === 'echo' ? 0xc89aff : event.fire === 'azure' ? 0x64d9ff
        : event.type === 'explosion' ? 0xffae55 : this.game.biome.color;
      const sparks = Math.max(1, Math.min(6, Math.floor(80 / Math.max(1, reach))));
      for (const cell of event.cells) this.burst(cell.x, cell.z, color, sparks, 3.1, { spread: .3 });
      const center = event.x !== undefined ? event : event.cells[0];
      if (center) {
        this.shock(center.x, center.z, color, 2.2 + reach * .07, event.type === 'echo' ? 0 : .95 + reach * .02);
        this.burst(center.x, center.z, color, this.quality ? 8 : 4, 1.4, { geo: 'sphere', size: 1.7, gravity: -2.2, lift: .5, y: .5, spread: .5 });
        this.impactLight(center.x, center.z, color, Math.min(62, 22 + reach * 1.8), 6 + reach * .16);
        if (reach >= 7 && event.type !== 'echo') this.hit(.035);
        this.heroSpark = Math.max(this.heroSpark, Math.min(1, .45 + reach * .03));
      }
      // Uma casa em cada três guarda a queimadura: o chão lembra por onde a horda passou.
      for (let i = 0; i < event.cells.length; i += 3) this.scorch(event.cells[i].x, event.cells[i].z, .8);
    }
    if (event.type === 'pickup') {
      const fx = PICKUP_FX[event.entityType] || PICKUP_FX.crystal;
      this.burst(event.x, event.z, fx.color, fx.count, fx.force, fx.burst);
      this.pulse(event.x, event.z, fx.ring, fx.size, .5);
      if (event.entityType === 'heart') this.impactLight(event.x, event.z, fx.color, 16, 5);
    }
    if (event.type === 'kill' || event.type === 'miniDefeated' && !event.champion) {
      const fx = deathFx(event.entityType);
      this.burst(event.x, event.z, fx.color, fx.count, fx.force, fx.burst);
      this.pulse(event.x, event.z, fx.ring, fx.size, .45);
      if (fx.scorch) this.scorch(event.x, event.z, fx.scorch);
      if (fx.shake) { this.shake = this.reducedMotion ? 0 : Math.max(this.shake, fx.shake); this.pulse(event.x, event.z, fx.ring, fx.size * 1.7, .9, .08); this.impactLight(event.x, event.z, fx.ring, 38, 8); }
      if (fx.stop) this.hit(fx.stop);
    }
    if (event.type === 'enemyHit') this.burst(event.x, event.z, 0xffedd0, 4, 1.3);
    if (event.type === 'enemyHeal' || event.type === 'enemyMend') { this.pulse(event.x,event.z,0xabe8c9,.7,.6); this.burst(event.x,event.z,0x9feabf,7,1); }
    if (event.type === 'mimicAwake') { this.burst(event.x,event.z,0xe1ad7c,9,2); this.pulse(event.x,event.z,0xffb274,.8,.7); }
    if (event.type === 'blocked') { this.pulse(event.x,event.z,0xb4eafa,1.2,.6); this.burst(event.x,event.z,0xc7f2ff,10,2); }
    if (event.type === 'webBurst') for (const cell of event.cells) { this.pulse(cell.x,cell.z,0x90dfee,.65,.7); this.burst(cell.x,cell.z,0xb8e9f7,4,1); }
    if (event.type==='hurt') {
      const burn=event.de?.tipo==='chao';
      const color=burn?0xff972c:0xff414d;
      this.shake=this.reducedMotion ? 0 : burn ? .055 : .19;
      this.heroSpark=burn?.31:1;
      if (!burn) this.hit(.056);
      this.burst(event.x,event.z,color,burn?4:11,burn?1.3:3.4,{y:.72,spread:.37,lift:.64,gravity:9});
      if (!burn) {
        this.pulse(event.x,event.z,color,1.73,.36);
        this.impactLight(event.x,event.z,color,14,3,.73);
      }
    }
    if (event.type === 'chargeTrail') this.burst(event.x, event.z, 0xff9067, 4, 1);
    if (event.type === 'revive' || event.type === 'miniboss') { this.pulse(event.x, event.z, event.type === 'miniboss' ? 0xff7c52 : 0xa9edff, 2.8, 1); this.burst(event.x, event.z, 0xffd88e, 26, 3); }
    if (event.type === 'relic' || event.type === 'relicDrop') {
      // A raridade dita o tamanho da festa: mais anéis, mais lascas e mais luz na épica.
      const relic = relicById(event.id), fx = rarityFx(relic?.rarity), color = new THREE.Color(relic?.color || '#ffdc89');
      for (let i = 0; i < fx.rings; i++) this.pulse(event.x, event.z, color, 1.9 + i * 1.4, .8 + i * .25, i * .12);
      this.burst(event.x, event.z, color, fx.count, fx.force, { geo: 'crystal', size: 1.2, spread: .4 });
      this.impactLight(event.x, event.z, color, fx.light, 7, 1.4);
      if (fx.shake) this.shake = this.reducedMotion ? 0 : Math.max(this.shake, fx.shake);
    }
    if (event.type === 'skill') {
      const colors = { power: 0xff985c, range: 0xff985c, capacity: 0xb5a0ff, fuse: 0xb5a0ff, health: 0xfb7993, heal: 0xfb7993, vampire: 0xfb7993, speed: 0x72dcc5, dash: 0x72dcc5, magnet: 0x72dcc5 };
      const p = this.game.player, color = colors[event.id] || skillById(event.id)?.color || '#d9b7ff'; this.skillAura = { color, life: 1.3 };
      this.pulse(p.x, p.z, color, 1.8, .75); this.pulse(p.x, p.z, color, .9, 1.1); this.burst(p.x, p.z, color, 24, 2.5);
    }
  }
  // Chegada e queda do guardiao, incluindo a coreografia de entrada.
  handleGuardianEntry(event) {
    if (event.type === 'bossEnraged') { const b = this.game.boss; if (b) { const color = new THREE.Color(this.game.biome.color); this.pulse(b.x, b.z, color, 4, 1.4); this.pulse(b.x, b.z, color, 2.5, .8); this.burst(b.x, b.z, color, 35, 4); this.shake = this.reducedMotion ? 0 : .25; this.hit(.04); } }
    // A entrada do primeiro guardiao e uma coreografia de quatro batidas. O jogo
    // esta congelado em phase 'transition', entao nada disso pode ferir ninguem.
    if (event.type === 'bossEntrance') {
      this.bossEntry = { age: 0, duration: event.duration + .4, depth: .9 };
      this.shake = this.reducedMotion ? 0 : .12;
    }
    if (event.type === 'bossEntranceBeat') {
      const color = new THREE.Color(event.color), { x, z } = event, soft = this.reducedMotion;
      if (event.kind === 'rumble') {
        // O chao acorda: poeira sobe num anel largo e a luz implode no trono.
        this.shake = soft ? 0 : .2;
        this.pulse(x, z, color, 1.3, 1.7, 0, true);
        for (let i = 0; i < (soft ? 5 : 16); i++) {
          const a = i / (soft ? 5 : 16) * Math.PI * 2, r = 3 + Math.random() * 2.2;
          this.burst(x + Math.cos(a) * r, z + Math.sin(a) * r, 0xb9a6c8, soft ? 1 : 3, 1,
            { geo: 'sphere', size: 1.3, gravity: -1.5, lift: .5, spread: .9 });
        }
      }
      if (event.kind === 'fissure') {
        // Quatro fendas correm para fora, uma casa por vez.
        this.shake = soft ? 0 : .28;
        this.pulse(x, z, color, 5.2, .95);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          for (let step = 1; step <= 6; step++) {
            const cx = x + dx * step, cz = z + dz * step;
            this.later(step * .055, () => {
              this.burst(cx, cz, color, soft ? 1 : 4, 1.5, { geo: 'crystal', size: 1.1, spread: .35 });
              if (!soft) this.burst(cx, cz, 0xffffff, 2, .8, { size: .7, gravity: 3, spread: .3 });
              if (!soft && step % 2 === 0) this.scorch(cx, cz, .65);
            });
          }
        }
      }
      if (event.kind === 'summon') {
        // A escolta e puxada para dentro: anel que implode e depois estoura.
        this.shake = soft ? 0 : .18;
        for (const unit of event.escort || []) {
          this.pulse(unit.x, unit.z, color, 1.7, .75, 0, true);
          this.later(.28, () => {
            this.burst(unit.x, unit.z, color, soft ? 3 : 12, 2.2, { geo: 'crystal', size: 1 });
            this.impactLight(unit.x, unit.z, color, 22, 5, 1);
          });
        }
      }
      if (event.kind === 'slam') {
        // Ele pousa. E a unica batida que tem direito a hitStop.
        this.shake = soft ? 0 : .6;
        this.hit(.13);
        this.shock(x, z, color, 6.2, 2);
        this.burst(x, z, 0xffffff, soft ? 6 : 26, 3.4, { size: 1.9, gravity: 5, spread: .5 });
        this.burst(x, z, 0xf6ecff, soft ? 4 : 20, 2.4, { geo: 'sphere', size: 2.3, gravity: -2.2, lift: .5, y: .6, spread: 1.5 });
        this.pulse(x, z, 0xffffff, 3.2, .4);
        this.impactLight(x, z, color, 62, 16, 1.5);
        for (let i = 1; i <= 2; i++) this.later(i * .1, () => this.pulse(x, z, color, 4.5 + i * 3.6, .9 + i * .2));
      }
    }
    if (event.type === 'boss') {
      // Entrada do guardião: a arena escurece, o holofote acende nele e três ondas varrem o chão.
      const b = this.game.boss;
      if (b) {
        const color = new THREE.Color(this.game.biome.color);
        this.bossEntry = { age: 0, duration: 1.9 };
        for (let i = 0; i < 3; i++) this.pulse(b.x, b.z, color, 3.6 + i * 2.1, 1 + i * .3, i * .17);
        this.burst(b.x, b.z, color, 36, 4.2, { geo: 'crystal', size: 1.4, spread: .8 });
        this.burst(b.x, b.z, color, this.quality ? 14 : 6, 1.6, { geo: 'sphere', size: 2.2, gravity: -2.6, lift: .4, y: .6, spread: 1.4 });
        this.scorch(b.x, b.z, 1.7); this.shake = this.reducedMotion ? 0 : .34; this.hit(.1);
      }
    }
    if (event.type === 'bossDefeated') {
      this.burst(event.x, event.z, 0xffc778, 80, 8, { spread: 1.2 });
      this.burst(event.x, event.z, new THREE.Color(this.game.biome.color), 24, 3, { geo: 'crystal', size: 1.6, gravity: 4, spread: 1 });
      for (let i = 0; i < 3; i++) this.pulse(event.x, event.z, 0xffd695, 5 + i * 2.4, 1.1 + i * .3, i * .13);
      this.impactLight(event.x, event.z, 0xffd695, 52, 11, 2);
      this.scorch(event.x, event.z, 1.8); this.shake = this.reducedMotion ? 0 : .45; this.hit(.12);
    }
  }
  // Maestrias, arcos, impactos e ancoras.
  handleAbilities(event) {
    if (event.type === 'mastery') {
      this.skillAura={color:event.color,life:2.5};
      for (const [i,size] of [1.2,2.3,3.5].entries()) this.pulse(event.x,event.z,event.color,size,1.4,i*.1);
      this.burst(event.x,event.z,event.color,55,4,{geo:'crystal',size:1.2,spread:.6}); this.heroAction={kind:'skill',age:0,duration:1};
      this.impactLight(event.x,event.z,event.color,40,8,1.6); this.hit(.07); this.heroSpark=1;
    }
    if (event.type === 'arenaRite') {
      const cor = event.color || 0xc5a1ff;
      // Escalonado pelas casas: o rito derruba pilares em sequencia, e um
      // estouro unico leria como uma explosao so, nao como um desabamento.
      for (const [i, c] of (event.cells || []).entries()) {
        const atraso = Math.min(.6, i * .05);
        this.pulse(c.x, c.z, cor, 1.8, .7, atraso);
        this.later(atraso, () => this.burst(c.x, c.z, cor, 6, 1.6, { geo: 'crystal', size: 1, gravity: -1.4, lift: .5, y: .4, spread: .4 }));
      }
      const centro = (event.cells || [])[Math.floor((event.cells || []).length / 2)];
      if (centro) this.impactLight(centro.x, centro.z, cor, 26, 10, 1.4);
      this.hit(.04);
    }
    if (event.type === 'chainArc') {
      const steps=12;
      for(let i=0;i<=steps;i++) { const k=i/steps; this.burst(event.from.x+(event.x-event.from.x)*k,event.from.z+(event.z-event.from.z)*k,0xffe698,1,.4); }
      this.pulse(event.x,event.z,0xffe698,.5,.25);
    }
    if (event.type === 'comet') for(const c of event.cells) { this.pulse(c.x,c.z,0x6cf0d8,.7,.6);this.burst(c.x,c.z,0x6cf0d8,5,1.5); }
    if (event.type === 'arenaShift') {
      for(const c of event.cells) {this.burst(c.x,c.z,event.color,6,2);this.pulse(c.x,c.z,event.color,.8,.9);}
      this.shake=this.reducedMotion?0:.2;
    }
    if(event.type==='bossStep' && !this.reducedMotion) {
      this.burst(event.x,event.z,this.game.biome.color,4,.65);
      this.pulse(event.x,event.z,this.game.biome.color,.55,.22);
    }
    if (event.type === 'bossImpact' && event.damage === 0) {
      this.pulse(event.x, event.z, 0x5de2cd, 1.8, .78);
      this.burst(event.x, event.z, 0x94f1ee, 8, 1.35, { y: .8 });
    } else if (event.type === 'bossImpact') {
      this.shock(event.x,event.z,event.color,2.6,1.2);
      this.burst(event.x,event.z,event.color,24,3,{spread:.6});
      for(const c of event.cells.slice(0,18))this.burst(c.x,c.z,event.color,3,1.2);
      this.impactLight(event.x,event.z,event.color,34,8);
      this.shake=this.reducedMotion?0:.22; this.hit(.045);
    }
    if (event.type === 'anchorBroken') {
      this.pulse(event.x,event.z,0xaaffe0,2.4,1);this.burst(event.x,event.z,0xe6ffe9,28,3);
      if(event.target) {
        for(let i=0;i<=12;i++) {
          const k=i/12;
          this.burst(event.x+(event.target.x-event.x)*k,event.z+(event.target.z-event.z)*k,0xaaffe0,2,.3);
        }
        this.pulse(event.target.x,event.target.z,0xaaffe0,2.8,1);
      }
    }
  }
  // A arena viva: perigo, remodelagem, campeao e os golpes do guardiao.
  handleArenaLife(event) {
    if (event.type === 'wardReady') this.pulse(event.x,event.z,0xb3e5d4,.8,.7);
    // O mapa acabou e a fenda mandou reforco. Cada chegada tem a propria boca.
    if (event.type === 'arenaCleared') {
      const cor = new THREE.Color(event.color);
      this.shake = this.reducedMotion ? 0 : .34;
      for (const [i, c] of (event.cells || []).entries()) {
        this.later(i * .12, () => {
          this.pulse(c.x, c.z, cor, 2.2, .8, 0, true);
          this.burst(c.x, c.z, cor, this.reducedMotion ? 3 : 16, 2.6, { geo: 'crystal', size: 1.2, spread: .5 });
          this.impactLight(c.x, c.z, cor, 30, 8, 1.2);
        });
      }
    }
    // O cenario ataca sozinho, sem inimigo por perto. A brasa sobe do chao no
    // instante do anuncio para separar 'o mapa te quer morto' de 'alguem te
    // quer morto' — o telegrafo sozinho nao dizia de onde vinha.
    if (event.type === 'hazard') {
      const color = new THREE.Color(this.game.biome.color);
      const cells = event.cells.slice(0, 24);
      // Duas respiradas, nao um flash: o anuncio sozinho se perde no meio da
      // partida, e o telegrafo ainda tem 1,65s de vida pela frente.
      const respirar = forca => {
        for (const cell of cells)
          this.burst(cell.x, cell.z, color, this.reducedMotion ? 1 : forca, 1,
            { geo: 'round', size: 1.15, gravity: -2.4, lift: .4, y: .08, spread: .6 });
      };
      respirar(5);
      if (!this.reducedMotion) this.later(.55, () => respirar(3));
      const first = cells[0];
      if (first) { this.pulse(first.x, first.z, color, 1.8, .9, 0, true); this.impactLight(first.x, first.z, color, 18, 6, 1); }
    }
    // A arena do duelo se reconstroi inteira: buildArena e puramente apresentacao,
    // entao o mesh do jogador sobrevive e os dinamicos voltam por ensureObject.
    if (event.type === 'arenaReshape') {
      this.buildArena();
      const cx = (this.game.width - 1) / 2, cz = (this.game.height - 1) / 2;
      for (const size of [3, 6, 10]) this.pulse(cx, cz, event.color, size, 1.1);
      for (const cell of event.cells.slice(0, 40)) {
        if (cell.to) this.burst(cell.x, cell.z, 0xb9a6c8, this.reducedMotion ? 1 : 6, 1.5, { geo: 'sphere', size: 1.5, gravity: -1.6, lift: .6, spread: .7 });
        else this.burst(cell.x, cell.z, event.color, this.reducedMotion ? 1 : 5, 2.4, { geo: 'crystal', size: 1.1, spread: .4 });
      }
      this.shake = this.reducedMotion ? 0 : .5; this.hit(.12);
      this.impactLight?.(cx, cz, event.color, 46, 14, 1.8);
    }
    // Uma casa que fecha merece o oposto do estilhaco: poeira subindo no lugar.
    if (event.type === 'raise') { this.burst(event.x, event.z, 0xb9a6c8, this.reducedMotion ? 2 : 7, 1.6); this.pulse(event.x, event.z, 0xcbb6da, .7, .5); }
    if (event.type === 'champion') { this.pulse(event.x, event.z, 0xffb05a, 3.4, 1.1); this.burst(event.x, event.z, 0xffc98a, 26, 3); this.shake = this.reducedMotion ? 0 : .26; }
    if (event.type === 'bossFlee') {
      // Delay the closing flare until the last sliver of the rig is gone.
      this.bossEntry = { age: 0, duration: 3, depth: 1 };
      for (const size of [4.4, 2.6, 1.2]) this.pulse(event.x, event.z, event.color, size, .9);
      this.burst(event.x, event.z, event.color, this.reducedMotion ? 6 : 44, 5);
      this.shake = this.reducedMotion ? 0 : .3; this.hit(.1);
      this.later(2.54,()=>{
        if (this.game.transition?.kind!=='flee' || this.game.boss?.id!==event.id) return;
        this.burst(event.x,event.z,event.color,28,3.7,{geo:'crystal',spread:.55,y:1.54,gravity:6});
        this.pulse(event.x,event.z,event.color,3.2,.46);
        this.impactLight(event.x,event.z,event.color,24,6,2.42);
      });
    }
    if (event.type === 'bossTeleport') for(const c of [event.from,event]) {this.pulse(c.x,c.z,event.color,1.6,1);this.burst(c.x,c.z,event.color,20,2,{geo:'crystal',size:1.1});}
    if (event.type === 'bossPhase') {
      // Virada de ato. O III é o clímax da luta: escurece mais, sacode mais e para o tempo por um instante.
      const climax = event.phase >= 3, color = new THREE.Color(event.color);
      this.bossEntry = { age: 0, duration: climax ? 2.1 : 1.3, depth: climax ? 1 : .55 };
      for (let i = 0; i < (climax ? 4 : 2); i++) this.pulse(event.x, event.z, color, 3 + i * 2, .9 + i * .28, i * .14);
      this.burst(event.x, event.z, color, climax ? 44 : 26, climax ? 4.6 : 3.4, { geo: 'crystal', size: 1.4, spread: .9 });
      if (climax) this.burst(event.x, event.z, color, this.quality ? 16 : 6, 1.8, { geo: 'sphere', size: 2.4, gravity: -2.8, lift: .4, y: .7, spread: 1.6 });
      this.scorch(event.x, event.z, climax ? 1.7 : 1.1);
      this.shake = this.reducedMotion ? 0 : climax ? .42 : .26; this.hit(climax ? .12 : .06);
    }
    if (event.type === 'bossSignature') {
      // Acumulação: anéis que implodem no guardião durante todo o telégrafo, resolvidos no bossImpact.
      const color = new THREE.Color(event.color), count = this.reducedMotion ? 1 : 3;
      const rings = Array.from({ length: count }, (_, i) =>
        this.pulse(event.x, event.z, color, 4.4, event.duration / count, event.duration * i / count, true));
      this.signatureCharge = { x: event.x, z: event.z, color, age: 0, duration: event.duration, next: 0, rings };
      this.impactLight(event.x, event.z, color, 20, 7, 1.8);
    }
    if (event.type === 'bossDash') {
      const cells = event.cells || [];
      for (const [i, cell] of cells.entries()) { this.burst(cell.x, cell.z, this.game.biome.color, 3, 1.6, { spread: .5 }); this.pulse(cell.x, cell.z, this.game.biome.color, .8, .35, i * .015); }
      if (event.from) this.burst(event.from.x, event.from.z, this.game.biome.color, 10, 2.4, { geo: 'round', size: 1.1, spread: .6 });
      this.shock(event.x, event.z, this.game.biome.color, 2, 1); this.shake = this.reducedMotion ? 0 : .2; this.hit(.035);
    }
    if (event.type === 'bossDodge') { this.burst(event.x, event.z, 0xd8e6ff, 8, 1.8, { geo: 'sphere', size: .8, gravity: 2, spread: .7 }); this.pulse(event.x, event.z, 0xd8e6ff, 1, .35); }
    // Recuo acontece o tempo todo: só um sopro de poeira, sem anel nem tremor.
    if (event.type === 'bossReposition' && !this.reducedMotion && this.time > (this.lastReposition || 0) + .45) { this.lastReposition = this.time; this.burst(event.x, event.z, this.game.biome.color, 3, .8, { size: .7, gravity: 4, y: .18, spread: .6 }); }
  }
  // Despacho do quadro. O corpo foi fatiado por assunto em 2026-09-12: eram
  // 271 linhas, o maior metodo do projeto depois que o handle foi quebrado.
  // As fatias sao contiguas e na mesma ordem -- e movimento de codigo, nao
  // reescrita. O estado que atravessa fatias viaja em q em vez de ficar solto.
  update(dt) {
    if (['paused', 'upgrade'].includes(this.game.phase)) dt = 0;
    const combatDt = dt;
    if (this.hitStop > 0) { this.hitStop = Math.max(0, this.hitStop - dt); dt *= .16; }
    if (this.atmosphere.reduced !== this.reducedMotion) this.applyAtmosphere();
    this.runTimers(dt);
    for (const extra of this.extras) extra.frame?.(this, dt, combatDt);
    this.time += dt; const t = this.time, game = this.game;
    const p = game.player, [px, pz] = this.at(p.x, p.z);
    const live = new Set();
    const q = { t, game, p, px, pz, live, combatDt };
    this.stepHeroi(dt, q);
    this.stepEntidades(dt, q);
    this.trails.frame(this,this.objects.get(game.boss?.id)?.userData.actor,encounterCast(game),combatDt);
    this.stepAvisos(dt, q);
    this.stepEfeitos(dt, q);
    this.stepCamera(dt, q);
  }
  // O heroi: posicao, pose, passada, acao e aura.
  stepHeroi(dt, q) {
    const { t, game, p, px, pz, live } = q;
    this.playerMesh.position.x = THREE.MathUtils.damp(this.playerMesh.position.x, px, 25, dt);
    this.playerMesh.position.z = THREE.MathUtils.damp(this.playerMesh.position.z, pz, 25, dt);
    const pose = this.playerMesh.userData.pose;
    if (this.heroAction) this.heroAction.age += dt;
    animateSpark(this.playerMesh, game, this.heroAction, t, dt, this.reducedMotion);
    if (this.skillAura) this.skillAura.life -= dt;
    pose.ring.material.color.set(this.skillAura?.life > 0 ? this.skillAura.color : p.fire === 'azure' ? 0x59caff : 0xffc180);
    pose.ring.material.emissive.set(this.skillAura?.life > 0 ? this.skillAura.color : p.fire === 'azure' ? 0x189de8 : 0xff9441);
  }
  // Ancoras, inimigos, chefe, bombas e itens.
  stepEntidades(dt, q) {
    const { t, game, p, px, pz, live } = q;
    for (const anchor of game.anchors || []) {
      live.add(anchor.id);
      const obj = this.ensureObject(anchor.id, () => this.makeAnchor(anchor.color), anchor);
      const core = obj.getObjectByName('rune-core');
      core.rotation.y = this.reducedMotion ? 0 : t * 1.7;
      core.position.y = this.reducedMotion ? 0 : Math.sin(t * 3.7) * .079;
      obj.getObjectByName('rune-ring-glow').scale.setScalar(this.reducedMotion ? 1 : 1 + Math.sin(t * 3) * .045);
      core.scale.setScalar(anchor.hp === 1 ? .82 : 1);
    }
    const cast = encounterCast(game);
    this.horde.begin();
    for (const entity of [...game.enemies, ...(game.boss ? [game.boss] : [])]) {
      live.add(entity.id);
      const batch=this.horde.batches.get(entity.type);
      const obj=this.ensureObject(entity.id,()=>batch?new THREE.Group():this.makeEnemy(entity.type,entity.variant || game.biome.id),entity);
      const [x,z]=this.at(entity.x,entity.z);
      const spell=batch && game.warnings.find(w=>w.caster===entity.id);
      const moving = !obj.userData.airborne && Math.abs(obj.position.x - x) + Math.abs(obj.position.z - z) > .02;
      const damping = entity.chargeSteps > 0 ? 35 : 13;
      obj.position.x = THREE.MathUtils.damp(obj.position.x, x, damping, dt); obj.position.z = THREE.MathUtils.damp(obj.position.z, z, damping, dt);
      const actor = obj.userData.actor;
      if (obj.userData.zero) {
        poseZero(this,obj,entity,moving,q.combatDt);
        continue;
      }
      if (actor) {
        // The warning clock stays aligned to simulation time through hit-stop.
        const warning = entity===game.finale ? cast : null;
        if (warning && !warning.solo && !actor.windup && !entity.stagger && actor.shot?.name !== 'Stagger')
          actor.prepare(warning.duration, warning.signature, warning.strike, warning.gesture);
        resetGesture(actor);
        actor.update(q.combatDt, {
          moving: game.active && moving, slow: entity.slow > 0, reducedMotion: this.reducedMotion,
          casting: !!warning, castTimer: warning?.timer, recovery: entity.recovery || 0,
          solo: warning?.solo ? soloPose(warning.solo.world,soloTime(warning)) : null,
          escape: game.transition?.kind === 'flee' ? 1-game.transition.timer/game.transition.duration : null,
          hitFlash: entity.hitFlash, exposed: entity.stagger > 0 || entity.exposed > 0,
        });
        obj.scale.setScalar(actor.arenaScale * (1 + (this.reducedMotion ? 0 : entity.hitFlash * .29)));
      } else if (batch) {
        // Keep this transform as the anchor for spells and hit effects even
        // when the fallback was visible while the GLB was loading.
        if (!obj.userData.native) {
          obj.clear(); obj.scale.setScalar(1); obj.position.y=0;
          obj.rotation.set(0,obj.rotation.y,0); obj.userData.native=true;
          obj.userData.labelHeight=batch.labelHeight;
        }
        hordePose(obj.userData,entity,moving,dt,this.reducedMotion,spell);
      } else animateEnemy(obj, entity, moving, t, dt, this.reducedMotion);
      if (entity.slow > 0 && Math.sin(t*15+entity.id) > .94 && dt > 0 && !this.reducedMotion) this.burst(entity.x,entity.z,0x86f5ff,1,.3);
      if (entity.stagger > 0) {
        const id = `stagger-${entity.id}`;
        live.add(id);
        const stars = this.ensureObject(id, () => {
          const group = new THREE.Group();
          for (let i = 0; i < 3; i++) {
            const a = i * Math.PI * 2 / 3;
            mesh(group, 'crystal', mat(0xaaffe0, 0x65efc7, .8), Math.sin(a) * .65, 0, Math.cos(a) * .65, .094, .153, .094, false);
          }
          return group;
        }, entity);
        stars.position.set(obj.position.x, obj.userData.labelHeight || 1.9, obj.position.z);
        stars.rotation.y = this.reducedMotion ? 0 : t * 2;
      }
      if (actor && game.active) {
        const target=entity.castTimer>0 && entity.castTarget ? entity.castTarget : game.player;
        // Face out from the stage during a solo. The floor locks independently.
        const dir=cast?.solo ? [10,15] : moving&&entity.facing ? entity.facing : [target.x-entity.x,target.z-entity.z];
        if(dir[0]||dir[1]) {
          const angle=Math.atan2(dir[0],dir[1]);
          const delta=Math.atan2(Math.sin(angle-obj.rotation.y),Math.cos(angle-obj.rotation.y));
          obj.rotation.y+=delta*(1-Math.exp(-dt*10));
        }
      } else if (!actor && (moving || entity.champion || entity.intent === 'cast' || spell)) {
        const target=spell?.target||p;
        const angle = moving && !spell ? Math.atan2(x - obj.position.x, z - obj.position.z)
          : Math.atan2(target.x - entity.x, target.z - entity.z);
        const turn = angle - obj.rotation.y;
        obj.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (this.reducedMotion ? 1 : 1 - Math.exp(-dt * 21));
      }
      if (entity.windup > 0) {
        if (!batch) obj.scale.set(1.12, .84 + (this.reducedMotion ? 0 : Math.sin(t * 13) * .04), 1.12);
        obj.rotation.y = Math.atan2(entity.chargeDir[0], entity.chargeDir[1]);
      }
      batch?.place(obj.userData,obj);
      if (entity === game.finale) animateEncounter(this,obj,entity,cast,q.combatDt);
    }
    this.horde.end();
    this.seal.update(this, dt, cast);
    for (const bomb of game.bombs) {
      live.add(bomb.id); const obj = this.ensureObject(bomb.id, () => this.makeBomb(), bomb);
      const urgency = Math.max(0, 1 - bomb.fuse / bomb.maxFuse), beat = this.reducedMotion ? 0 : Math.sin(t * (bomb.fuse < .7 ? 22 : 9)) * (.035 + urgency * .09);
      obj.scale.set(1 + beat, 1 - beat * .8, 1 + beat); obj.rotation.y = this.reducedMotion ? 0 : Math.sin(t) * .08;
      if (game.active && !this.reducedMotion && t > (obj.userData.sparkAt || 0)) { obj.userData.sparkAt = t + .22; this.burst(bomb.x, bomb.z, p.fire === 'azure' ? 0x6ae7ff : 0xffc478, 1, .65); }
    }
    for (const pickup of game.pickups) {
      live.add(pickup.id); const obj = this.ensureObject(pickup.id, () => this.makePickup(pickup.type, pickup.value), pickup);
      obj.position.y = this.reducedMotion ? 0 : Math.sin(t * 3 + pickup.id) * .055;
      obj.rotation.y = this.reducedMotion ? 0 : t * .9;
    }
  }
  // O telegrafo de ataque, que conta o tempo no chao, e a faxina do que morreu.
  stepAvisos(dt, q) {
    fallChampion(this,q.combatDt);
    const { t, game, p, px, pz, live } = q;
    this.telegraphs.update(this);
    for (const warning of game.warnings) {
      // Raised markers show the guardian's actual destination, not simply the
      // far end of a pattern. The clocks themselves share one instanced mesh.
      const spot = warning.landing || warning.path?.at(-1);
      if (!spot || warning.slam?.jump) continue;
      live.add(warning.id);
      const obj = this.ensureObject(warning.id, () => {
        const group = new THREE.Group();
        mesh(group, 'crystal', mat(0xffb874, 0xff5a31, .94), 0, .76, 0, .19, .5, .19, false);
        return group;
      }, spot);
      obj.rotation.y = this.reducedMotion ? 0 : t * 2;
    }
    for (const [id, obj] of this.objects) if (!live.has(id)) { obj.userData.actor?.dispose(); this.dynamic.remove(obj); this.objects.delete(id); }
    if (this.retiredBoss) {
      const obj = this.retiredBoss, elapsed = ['paused', 'upgrade', 'menu'].includes(game.phase) ? 0 : dt;
      obj.userData.actor.update(elapsed, { reducedMotion: this.reducedMotion }); obj.userData.retireTime -= elapsed;
      if (obj.userData.retireTime <= 0) { obj.userData.actor.dispose(); this.retiredBoss = null; }
    }
  }
  // Particulas, pulsos, luzes, holofote e marcas de queimado.
  stepEfeitos(dt, q) {
    const { t, game, p, px, pz, live } = q;
    this.field.update(dt);
    for (const pulse of this.pulses) {
      if (pulse.delay > 0) { pulse.delay -= dt; if (pulse.delay <= 0) pulse.mesh.visible = true; continue; }
      pulse.age += dt; const progress = Math.min(1, pulse.age / pulse.duration);
      pulse.mesh.scale.setScalar((pulse.implode ? .3 + pulse.size * (1 - progress) ** 1.6 : .3 + pulse.size * (1 - (1 - progress) ** 2)) * (pulse.fit ?? 1));
      pulse.mesh.material.opacity = pulse.implode ? .2 + progress * .7 : (1 - progress) ** 2 * .8;
      // Amostra so ate 75% da rampa: o ultimo tom e quase preto e some sozinho
      // no aditivo, o que comeria o fim do anel duas vezes.
      rampColor(pulse.ramp, progress * .75, pulse.mesh.material.color);
      if (progress >= 1) { this.fx.remove(pulse.mesh); pulse.mesh.material.dispose(); }
    }
    this.pulses = this.pulses.filter(pulse => pulse.age < pulse.duration);
    this.flashLight.intensity *= Math.exp(-dt * 13);
    this.backdrop.update(dt, this);

    this.atmosphere.update(dt, t);
    const base = this.baseLight;
    if (this.bossEntry) {
      this.bossEntry.age += dt;
      const k = Math.min(1, this.bossEntry.age / this.bossEntry.duration);
      const depth = (this.bossEntry.depth ?? 1) * (this.reducedMotion ? .16 : 1);
      const dim = (k < .16 ? k / .16 : (1 - (k - .16) / .84) ** 1.5) * depth;
      this.hemi.intensity = base.hemi * (1 - dim * .58); this.sun.intensity = base.sun * (1 - dim * .5); this.rim.intensity = base.rim * (1 + dim * .55);
      const boss = game.boss;
      if (boss) {
        const [bx, bz] = this.at(boss.x, boss.z);
        // Keep the keyed light above the tallest crown even during a solo.
        this.flashLight.position.set(bx - 2.2, 6.7, bz + 2.6);
        this.flashLight.color.set(game.biome.color);
        this.flashLight.distance = 13;
        this.flashLight.intensity = Math.max(this.flashLight.intensity, 35 * dim);
      }
      if (k >= 1) { this.bossEntry = null; this.hemi.intensity = base.hemi; this.sun.intensity = base.sun; this.rim.intensity = base.rim; }
    } else {
      // Eventos ambientais (raio, gêiser, sopro de gelo) acendem só a luz de contorno, nunca a tela.
      const flash = this.atmosphere.flash;
      this.rim.intensity = base.rim * (1 + flash * this.style.event.punch); this.hemi.intensity = base.hemi * (1 + flash * .28); this.sun.intensity = base.sun;
      this.rim.color.copy(base.rimColor).lerp(this.eventColor, Math.min(.85, flash));
    }
    if (this.signatureCharge) {
      const charge = this.signatureCharge; charge.age += dt;
      const boss = game.boss; if (boss) { charge.x = boss.x; charge.z = boss.z; }
      if (!this.reducedMotion && charge.age > charge.next) {
        charge.next = charge.age + .09;
        const a = Math.random() * Math.PI * 2, radius = 1.4 + Math.random() * 1.3;
        this.burst(charge.x + Math.cos(a) * radius, charge.z + Math.sin(a) * radius, charge.color, 1, .25, { geo: 'crystal', size: 1.1, gravity: -3.4, lift: .2, y: .15 });
      }
      if (charge.age >= charge.duration) this.signatureCharge = null;
    }
    // A luz de preenchimento vira o brilho reativo do chão sob o herói: pulsa em dano e explosão.
    this.heroSpark = Math.max(0, this.heroSpark - dt * 2.4);
    this.fill.position.set(this.playerMesh.position.x, 2.68, this.playerMesh.position.z + .68);
    this.fill.intensity = base.fill * (1 + this.heroSpark * (this.reducedMotion ? .18 : .98)); this.fill.distance = 11 + this.heroSpark * 4;
    if (this.scorches.length) {
      for (const scorch of this.scorches) {
        scorch.age += dt; const fade = Math.max(0, 1 - scorch.age / scorch.life) ** .55;
        this.dummy.position.set(scorch.x, .03, scorch.z); this.dummy.scale.set(scorch.scale * fade, .01, scorch.scale * fade); this.dummy.updateMatrix();
        this.scorchMarks.setMatrixAt(scorch.slot, scorch.age >= scorch.life ? this.zeroMatrix : this.dummy.matrix);
      }
      this.scorches = this.scorches.filter(scorch => scorch.age < scorch.life);
      this.scorchMarks.instanceMatrix.needsUpdate = true;
    }
    this.shake = Math.max(0, this.shake - dt * 1.5);
  }
  // Enquadramento, seguimento, tremor e o desenho final.
  stepCamera(dt, q) {
    const { t, game, p, px, pz, live } = q;
    const inRun = game.phase !== 'menu', portrait = this.aspect < .85;
    this.targetSpan = (inRun ? Math.max(8.5 + (game.height - 13) * .35, (portrait ? 5.4 : 11 + (game.width - 15) * .55) / this.aspect) : Math.max(10.7, 12.4 / this.aspect)) / (inRun ? this.zoom : 1);
    this.safeClock = (this.safeClock || 0) - dt;
    if (this.safeClock <= 0) { this.safeClock = .25; this.readSafeArea(); }
    this.cameraSpan = this.reducedMotion ? this.targetSpan : THREE.MathUtils.damp(this.cameraSpan, this.targetSpan, 3.5, dt);
    this.frameCamera();
    const follow = inRun ? portrait ? .88 : Math.min(.65, Math.max(0, this.zoom - 1) * 1.8) : 0;
    const [alvoX, alvoZ] = this.limitarFoco(px * follow, pz * follow);
    this.cameraFocus.x = THREE.MathUtils.damp(this.cameraFocus.x, alvoX, 4, dt); this.cameraFocus.z = THREE.MathUtils.damp(this.cameraFocus.z, alvoZ, 4, dt);
    this.camera.position.set(this.cameraFocus.x + 10 + (Math.random() - .5) * this.shake, 19, this.cameraFocus.z + 15 + (Math.random() - .5) * this.shake);
    this.camera.lookAt(this.cameraFocus.x, -.1, this.cameraFocus.z); this.camera.updateMatrixWorld();
    this.renderer.info.reset(); this.composer.render();
  }
  /**
   * Prende o foco da camera dentro do tabuleiro.
   *
   * No retrato a camera segue o jogador a 88% -- sem isso o tabuleiro nao cabe
   * na tela estreita. Mas o jogador COMECA no canto (1,1), entao a camera
   * centrava no canto e mais de um terco da tela virava vazio preto, com o
   * tabuleiro cortado do outro lado. No desktop o defeito nao aparecia porque
   * la o follow e zero com zoom 1: o enquadramento e sempre o tabuleiro inteiro.
   *
   * at() centra o tabuleiro na origem, entao os limites do mundo sao
   * +/-(largura-1)/2 e +/-(altura-1)/2. O foco pode chegar ate a borda MENOS
   * metade do que a camera ve; quando a vista e maior que o tabuleiro, o limite
   * vira zero e a camera fica centrada, que e o comportamento certo.
   *
   * O fator 0.62 e empirico: a camera e isometrica (posicao +10x, +15z, altura
   * 19), entao nem x nem z do mundo mapeiam limpo num eixo da tela. Medi o vazio
   * na tela com o jogador nos quatro cantos e desci o fator ate ele sumir.
   */
  limitarFoco(x, z) {
    const g = this.game;
    if (!g) return [x, z];
    const vista = this.cameraSpan * .62;
    const limite = (metade) => Math.max(0, metade - vista);
    const lx = limite((g.width - 1) / 2), lz = limite((g.height - 1) / 2);
    return [THREE.MathUtils.clamp(x, -lx, lx), THREE.MathUtils.clamp(z, -lz, lz)];
  }
  setQuality(high) {
    this.quality = high;
    const ratio = high ? Math.min(window.devicePixelRatio, 1.6) : 1;
    this.renderer.setPixelRatio(ratio); this.composer.setPixelRatio(ratio);
    this.renderer.shadowMap.enabled = high; this.bloom.enabled = high;
    this.atmosphere.apply(this.style, { ...this.arenaSize, reducedMotion: this.reducedMotion, quality: high });
    if (!high) { for (const scorch of this.scorches) this.scorchMarks.setMatrixAt(scorch.slot, this.zeroMatrix); this.scorches = []; this.scorchMarks.instanceMatrix.needsUpdate = true; }
    this.resize();
  }
  animateBoss(event) {
    const boss = this.game.boss;
    if ((event.type==='boss' || event.type==='champion') && this.game.finale) {
      const rival=this.game.finale;
      const model=this.ensureObject(rival.id, () => this.makeEnemy(rival.type, rival.variant), rival);
      this.warmGuardian(model);
    }
    const obj = this.objects.get(event.id ?? boss?.id), actor = obj?.userData.actor;
    if (!actor) return;
    if (event.type === 'enemyHit') actor.play('Hit', { priority: 60 });
    if (event.type === 'warning' && !event.solo && !boss?.stagger) actor.prepare(event.duration, event.signature, event.strike,event.gesture);
    if (event.type === 'bossPhase' && !boss?.castTimer && !boss?.stagger) actor.changePhase();
    if (event.type === 'bossStagger') actor.stagger(boss?.stagger || (event.parry ? 2 : 4));
    if (event.type === 'bossImpact' || event.type==='championImpact') actor.impact();
    if (event.type === 'bossDefeated' || event.type==='championDefeated') {
      resetGesture(actor);
      actor.play('Death', { priority: 100, hold: true });
      obj.userData.retireTime = actor.clips.get('Death').duration;
      this.objects.delete(event.id); this.retiredBoss = obj;
    }
  }
}
