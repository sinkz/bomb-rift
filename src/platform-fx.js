import * as THREE from 'three';

// Remap the original instanced tiles and their masonry. This leaves actual
// negative space behind them. No duplicate island and no per-frame new meshes.
const fissure = `
  varying vec2 v;
  varying float seed;
  void main(){
    v = uv - .5;
    seed = instanceMatrix[3].x * .732 + instanceMatrix[3].z * .593;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
  }`;
const light = `
  varying vec2 v;
  varying float seed;
  uniform vec3 tint;
  uniform float pressure;
  uniform float steady;
  float tri(float t) {return abs(fract(t)-.5);}
  void main(){
    vec2 p = fract(seed)<.5 ? v.xy : v.yx;
    float shift = tri(p.x * 2. + seed)*.34 + tri(p.x*6.1)*.117 - .14;
    float branch = min(abs(p.y - shift),abs(p.x + p.y*.57 + shift*.46) + step(.0,p.y)*.24);
    float edge = .5 - max(abs(v.x),abs(v.y));
    float crack = 1.-smoothstep(.009,.033 + pressure*.021,branch);
    float aura = .32 * (1.-smoothstep(.02,.175,branch));
    float rim = .67 * (1.-smoothstep(.014,.089,edge));
    float heat = steady + (1.-steady)*pressure;
    gl_FragColor = vec4((.49 + .77 * heat)*tint + vec3(.73,.55,.32)*crack, max(crack + aura,rim)*(.55 + .38*heat));
  }`;

export class PlatformFX {
  constructor(parent) {
    const surface = new THREE.ShaderMaterial({
      vertexShader:fissure, fragmentShader:light, transparent:true, depthWrite:false,
      uniforms:{tint:{value:new THREE.Color()}, pressure:{value:0}, steady:{value:0}},
    });
    this.marks = new THREE.InstancedMesh(new THREE.PlaneGeometry().rotateX(-Math.PI/2),surface,256);
    this.marks.frustumCulled=false; this.marks.visible=false; this.marks.renderOrder=2;
    parent.add(this.marks);
    this.pivot = new THREE.Object3D(); this.mx = new THREE.Matrix4();
    this.reset();
  }
  reset() {
    this.falling=[]; this.marks.visible=false;
  }
  deck(scene,box,mat) {
    this.reset();
    const {width,height}=scene.game;
    const layer = material => {
      const batch = new THREE.InstancedMesh(box,material,width*height);
      batch.receiveShadow=true; batch.frustumCulled=false;
      scene.static.add(batch);
      return batch;
    };
    const skin=layer(scene.scenery.floor), lip=layer(scene.scenery.aether), rock=layer(mat(0x191d36));
    this.layers=[skin,lip,rock];
    const dummy=this.pivot;
    dummy.rotation.set(0,0,0);
    for(let z=0;z<height;z++) for(let x=0;x<width;x++){
      const [px,pz]=scene.at(x,z), index=z*width+x;
      const set=(batch,y,scale,thickness)=>{
        dummy.position.set(px,y,pz); dummy.scale.set(scale,thickness,scale); dummy.updateMatrix();
        batch.setMatrixAt(index,scene.game.isVoid(x,z)?scene.zeroMatrix:dummy.matrix);
      };
      set(skin,-.07,.99,.18);
      skin.setColorAt(index,scene.scenery.tileColor(x,z));
      set(lip,-.2,1,.089);
      const depth=.73+.37*Math.abs(Math.sin(x*5.49+z*2.14));
      set(rock,-.23-depth*.5,.997,depth);
    }
  }
  handle(scene,event) {
    if (event.type!=='rimFall') return;
    const {width,height}=scene.game;
    const add=(batch,index,slots,px,pz)=>{
      const rest=new THREE.Matrix4();
      batch.getMatrixAt(index,rest);
      rest.elements[12]-=px; rest.elements[14]-=pz;
      slots.push({batch,index,rest});
    };
    for(const {x,z} of event.cells) {
      const [px,pz]=scene.at(x,z), slots=[];
      for(const batch of this.layers) add(batch,z*width+x,slots,px,pz);
      const block=scene.blocks.get(`${x},${z}`);
      block?.traverse(child=>{
        const slot=scene.staticSlots.get(child.uuid);
        if (!slot) return;
        add(slot.batch,slot.index,slots,px,pz);
        scene.staticSlots.delete(child.uuid);
      });
      if (block) { scene.static.remove(block); scene.blocks.delete(`${x},${z}`); }
      const roll=Math.sin(x*1.5+z*2.7);
      this.falling.push({slots,px,pz,x,z,roll,age:-.047*(Math.min(x,width-x-1)+Math.min(z,height-z-1))-.061*(roll+1)});
    }
    scene.shake=scene.reducedMotion?0:Math.max(scene.shake,.23);
  }
  frame(scene,dt) {
    const {game,reducedMotion:soft}=scene, fx=this.marks, dummy=this.pivot;
    const pending=game.fracture, slam=game.warnings.find(w=>w.cracks?.length);
    let n=0;
    const paint = cells => {
      for (const {x,z} of cells) {
        if (n>=fx.instanceMatrix.count || game.isVoid(x,z)) continue;
        const [px,pz]=scene.at(x,z), tile=game.tile(x,z);
        const border=!x || !z || x===game.width-1 || z===game.height-1;
        this.mx.makeTranslation(px,border?.67:tile===2?.828:tile===1?1.015:.042,pz);
        fx.setMatrixAt(n++,this.mx);
      }
    };
    if (pending) paint(pending.cells);
    if (slam) paint(slam.cracks);
    fx.count=n; fx.visible=n>0;
    if (n) {
      fx.instanceMatrix.needsUpdate=true;
      const u=fx.material.uniforms, clock=pending || slam;
      u.tint.value.set(game.biome.color);
      u.pressure.value=1-clock.timer/clock.duration;
      u.steady.value=soft?1:0;
    }
    if (!this.falling.length) return;
    let write=0;
    for (const part of this.falling) {
      const {slots,x,z,px,pz,roll}=part;
      const start=part.age<=0;
      part.age+=dt;
      const u=soft?1:Math.max(0,Math.min(1,part.age/.92));
      if (start && u>0 && !soft && (x+z)%3===0)
        scene.burst(x,z,game.biome.color,4,2.7,{geo:'crystal',size:1.25,y:.25,spread:1,gravity:8});
      if (u>0) {
        dummy.position.set(px+Math.sign(px)*u*(.96+roll*.5),u*(1+roll*.36)-u*u*11,pz+Math.sign(pz)*u*1.45);
        dummy.rotation.set(u*roll*2,u*.68,u*1.65*Math.sin(x+z));
        dummy.scale.setScalar(1-u**3); dummy.updateMatrix();
        for(const {batch,index,rest} of slots) {
          batch.setMatrixAt(index,u===1?scene.zeroMatrix:this.mx.multiplyMatrices(dummy.matrix,rest));
          batch.instanceMatrix.needsUpdate=true;
        }
      }
      if (u<1) this.falling[write++]=part;
    }
    this.falling.length=write;
  }
}
