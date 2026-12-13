import * as T from 'three';
import { still } from './assets.js';
import { lumeFlower, motifColors } from './cast.js';
import { BEAT } from './score.js';

// Back plate at the far clip plane. Sampling the upper part of the painted
// island keeps the illustrated hero outside the live arena. No second camera.
function invertedSky() {
  const image=new T.TextureLoader().load(still('mirror'));
  image.colorSpace=T.SRGBColorSpace;
  const material=new T.ShaderMaterial({
    uniforms:{ sky:{value:image},time:{value:0},drive:{value:0},aspect:{value:1} },
    vertexShader:`varying vec2 v;
      void main() { v=uv;gl_Position=vec4(position.xy,1.,1.); }`,
    fragmentShader:`uniform sampler2D sky;
      uniform float time,drive,aspect;
      varying vec2 v;
      void main() {
        vec2 uv=(v-.5)*vec2(min(1.,aspect*.67),min(1.,1.65/aspect)*.52)+vec2(.5,.727);
        vec3 image=texture2D(sky,uv).rgb;
        float dash=.5+.5*sin(4.*time+v.x*22.+v.y*37.);
        float flank=abs(v.x-.5)*2.;
        vec3 mist=mix(vec3(.13,.009,.17),vec3(.012,.072,.21),v.x);
        float shade=smoothstep(.08,.63,length((v-.5)*vec2(1.,1.2)));
        vec3 col=image*(.10+.39*shade)*vec3(1.35,.68,1.16);
        col+=mist*(.08+flank*flank*(.19+.05*dash+.21*drive));
        gl_FragColor=vec4(col,1.);
      }`,
    depthWrite:false,
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
  mesh.frustumCulled=false;
  mesh.renderOrder=100;
  return mesh;
}

function innerDial() {
  const root=new T.Group();
  const materials=[0xff79cb,0x6bf3ff].map(color=>new T.MeshBasicMaterial({
    color,transparent:true,depthWrite:false,opacity:.6,blending:T.AdditiveBlending,side:T.DoubleSide,
  }));
  const arcs=new T.InstancedMesh(new T.BoxGeometry(1,1,1),materials[0],64);
  const tick=new T.Object3D();
  for(let i=0;i<64;i++) {
    const a=i*2*Math.PI/64;
    tick.position.set(10.15*Math.sin(a),0,10.15*Math.cos(a));
    tick.rotation.y=a;
    tick.scale.set(i%4===0?.119:.053,.041,i%4===0?.55:.23);
    tick.updateMatrix();
    arcs.setMatrixAt(i,tick.matrix);
  }
  root.add(arcs);
  // The spectrum sits *outside* the playable cells. Keep the ground free
  // for the actual telegraphs. All 64 bars share one draw call.
  const bars=new T.InstancedMesh(new T.BoxGeometry(.087,1,.087),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.77,
  }),64);
  bars.frustumCulled=false;
  bars.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(bars);
  root.userData={bars,tick,hue:new T.Color(),color:new T.Color()};
  for(const [r,i] of [[9.72,1],[10.6,0],[10.66,1]]) {
    const arc=new T.Mesh(new T.RingGeometry(r,r+.029,132,1,.1+r,Math.PI*1.74),materials[i]);
    arc.rotation.x=-Math.PI/2;
    root.add(arc);
  }
  root.position.y=-1.45;
  return root;
}

function spectrum(root,phase,warning,beat,hit) {
  const {bars,tick,hue,color}=root.userData;
  const motif=warning?.motif??hit?.motif??0;
  const charge=warning ? 1-warning.timer/warning.duration : 0;
  const burst=hit ? Math.max(0,1-(beat-hit.at)/2.1) : 0;
  const pump=Math.exp(-4*(beat%1));
  const intensity=.18+.05*phase+charge*.73+burst;
  hue.setHex(motifColors[motif]);
  for(let i=0;i<bars.count;i++) {
    const a=i*Math.PI/32;
    const crest=.5+.5*Math.cos(a*(motif+3)-beat*2.58);
    const overtone=.52+.48*Math.sin(5.07*i+beat*(i%3+1));
    const h=.055+intensity*(.09+crest*.47+overtone*.36+pump*.46);
    tick.position.set(10.41*Math.sin(a),h*.5,10.41*Math.cos(a));
    tick.rotation.y=a;
    tick.scale.set(1,h,1);
    tick.updateMatrix();
    bars.setMatrixAt(i,tick.matrix);
    color.setHex(i%4?0x56a8fb:0xff91ec).lerp(hue,.23+charge*.58);
    bars.setColorAt(i,color.multiplyScalar(.38+.81*intensity+burst*.36));
  }
  bars.instanceMatrix.needsUpdate=true;
  bars.instanceColor.needsUpdate=true;
}

export class MirrorFX {
  constructor(memory){this.memory=memory;}
  badge(scene) {
    const {pose}=scene.playerMesh.userData;
    if (!pose.native) return;
    if (!this.flower && this.memory.state.glow) {
      this.flower=lumeFlower();
      pose.head.add(this.flower);
    }
    if(this.flower)this.flower.visible=this.memory.state.glow;
  }
  handle(scene,event) {
    const g=scene.game;
    if(event.type==='arena') {
      this.badge(scene);
      scene.backdrop.sky.visible=!g.zero;
      if(g.zero){
        this.last=null;
        this.hit=null;
        if(!this.sky){
          this.sky=invertedSky();
          this.dial=innerDial();
          scene.scene.add(this.sky,this.dial);
        }
        scene.backdrop.uniforms.tint.value.set(0xc258cc);
        scene.backdrop.uniforms.rim.value.set(0x29dfea);
        scene.rim.color.set(0xff67eb);
        scene.baseLight.rimColor.set(0xff67eb);
        scene.fill.color.set(0x9e7dfd);
      }
      if(this.sky)this.sky.visible=this.dial.visible=!!g.zero;
      return;
    }
    if(event.type==='dash' && this.memory.state.glow && !scene.reducedMotion) {
      for(const [x,z] of [[event.fromX,event.fromZ],[event.x,event.z]])
        scene.burst(x,z,0x6dfdf1,6,1.46,{geo:'crystal',gravity:-.63,size:.91,y:.37,spread:.5});
    }
    if (!g.zero) return;
    if(event.type==='mirrorMark'){
      const color=event.mirrorSkill?0x40eeff:0xff6bd3;
      scene.shock(event.x,event.z,color,2.47,.83);
      if(event.mirrorSkill)scene.burst(event.x,event.z,color,14,1.68,{geo:'crystal',gravity:-1.1,lift:.81,y:1.37});
    }
    if(event.type==='mirrorLand'){
      const obj=scene.objects.get(g.boss?.id);
      const [x,z]=scene.at(event.x,event.z);
      obj?.position.set(x,0,z);
      scene.burst(event.x,event.z,0xed75ce,28,3.7,{spread:.81});
      scene.shock(event.x,event.z,0xffd354,3.6,.49);
    }
    if(event.type==='echoReturn'){
      scene.burst(event.x,event.z,0x58fadb,20,2.7,{geo:'crystal',y:1.7,spread:.6});
      scene.shock(event.x,event.z,0x52f8d2,2.84,.54);
      scene.impactLight(event.x,event.z,0x55fffa,19,5,1.6);
    }
    if(event.type==='bossImpact'){
      this.hit={at:g.totalTime/BEAT,motif:event.motif};
      scene.pulse(event.x,event.z,motifColors[event.motif],1.91,.46);
      scene.impactLight(event.x,event.z,motifColors[event.motif],21,5,1.16);
    }
  }
  frame(scene) {
    if(!scene.game.zero || !this.sky || !this.sky.visible)return;
    const t=scene.game.totalTime,clock=t/BEAT;
    const soft=scene.reducedMotion;
    const u=this.sky.material.uniforms;
    u.aspect.value=scene.aspect||1;
    u.time.value=soft?0:t;
    u.drive.value=soft?0:Math.exp(-5*(clock%1));
    this.dial.rotation.y=soft?0:clock*Math.PI/64;
    this.dial.position.y=-1.45+u.drive.value*.06;
    this.dial.userData.bars.visible=!soft && !!scene.quality;
    if (this.dial.userData.bars.visible && scene.game.active)
      spectrum(this.dial,scene.game.boss?.phase || 1,scene.game.warnings[0],clock,this.hit);
    if(scene.game.active && !soft && this.last!==Math.floor(clock)){
      this.last=Math.floor(clock);
      const angle=clock*Math.PI/8;
      scene.burst(7+9.62*Math.cos(angle),6+9.62*Math.sin(angle),this.last%2?0xff78e7:0x66ffff,6,1.85,
        {geo:'crystal',y:-1.15,gravity:-1.04,lift:.26,spread:.63,size:1.43});
    }
  }
}
