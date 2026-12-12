import * as THREE from 'three';

const tones = {
  chao:0xff9430, bomba:0xffb544, spore:0xc0fb70, weaver:0xf879eb,
  wisp:0x67edff, ember:0xff692a,
};
const ringFragment=`
  varying vec2 corner;
  uniform float life;
  uniform float local;
  uniform vec3 tint;
  void main(){
    float r=length(corner);
    float angle=abs(atan(corner.y,corner.x));
    float mask=1.-smoothstep(.91,1.0,angle);
    float arc=abs(r-.619);
    float mark=1.-smoothstep(.046,.065,arc);
    float split=step(.45,fract(angle*4.));
    float tick=(1.-smoothstep(.009,.018,abs(r-.748)))*split;
    float wedge=1.-smoothstep(.049,.064,abs(corner.x+abs(corner.y)*.74-.906));
    wedge*=1.-smoothstep(.124,.162,abs(corner.y));
    float shape=max((mark+tick)*mix(mask,1.,local),wedge*(1.-local));
    if(shape<.02)discard;
    vec3 color=mix(tint,vec3(1.),max(wedge*(1.-local),.54*step(arc,.012)));
    gl_FragColor=vec4(color,shape*life);
    #include <colorspace_fragment>
  }`;

// A plane rotated -pi/2 around X maps its positive Y onto negative world Z.
export function hitAngle(dx,dz) {
  return Math.hypot(dx,dz)<.2 ? null : -Math.atan2(dz,dx);
}

export function criarHitDirection() {
  let arc,trail,source,host,edge,anim;
  let age=0,duration=0;
  const uniforms={life:{value:0},local:{value:0},tint:{value:new THREE.Color()}};
  function mount(scene) {
    if (scene===host) return;
    const simple={transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false};
    arc=new THREE.Mesh(new THREE.PlaneGeometry(2.8,2.8),new THREE.ShaderMaterial({
      ...simple, uniforms, fragmentShader:ringFragment,
      vertexShader:'varying vec2 corner; void main(){corner=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    }));
    trail=new THREE.Mesh(new THREE.PlaneGeometry(1,.078),new THREE.MeshBasicMaterial(simple));
    source=new THREE.Mesh(new THREE.RingGeometry(.46,.53,24),new THREE.MeshBasicMaterial(simple));
    for(const mesh of [arc,trail,source]) {
      mesh.rotation.x=-Math.PI/2;
      mesh.renderOrder=8;
      mesh.visible=false;
      scene.scene.add(mesh);
    }
    host=scene;
    if (typeof document!=='undefined') {
      edge=document.createElement('div');
      edge.className='impact-edge';
      edge.setAttribute('aria-hidden','true');
      document.querySelector('.arena-card')?.append(edge);
    }
  }
  function clear() {
    duration=0;
    if (arc) arc.visible=source.visible=trail.visible=false;
    anim?.cancel();
  }
  return {
    handle(scene,e) {
      if (e.type==='arena' || e.type==='map') return clear();
      if (!['hurt','blocked'].includes(e.type)) return;
      mount(scene);
      const origin=e.de || e;
      const [x,z]=scene.at(e.x,e.z),[sx,sz]=scene.at(origin.x,origin.z);
      const dx=sx-x,dz=sz-z,dist=Math.hypot(dx,dz),angle=hitAngle(dx,dz);
      const shield=e.type==='blocked', fire=origin.tipo==='chao';
      const boss=['boss','champion','golpe'].includes(origin.tipo);
      const tint=shield?0x60ffee:boss?scene.game.biome.color:tones[origin.tipo] || 0xff3858;
      uniforms.tint.value.set(tint);
      uniforms.local.value=angle===null ? 1 : 0;
      arc.visible=true;
      arc.position.set(x,.14,z);
      arc.rotation.z=angle || 0;
      trail.visible=dist>2.25;
      source.visible=dist>1.3;
      trail.material.color.set(tint); source.material.color.set(tint);
      source.position.set(sx,.125,sz);
      if (trail.visible) {
        trail.position.set((x+sx)/2,.115,(z+sz)/2);
        trail.rotation.z=angle;
        trail.scale.set(dist-1.5,1,1);
      }
      age=0;
      duration=fire?.5:.83;
      if (edge) {
        let cx=50,cy=50;
        if (angle!==null) {
          const from=scene.projectWorld(origin.x,origin.z,0), to=scene.projectWorld(e.x,e.z,0);
          const scale=50/Math.max(1,Math.abs(from.x-to.x),Math.abs(from.y-to.y));
          cx+=(from.x-to.x)*scale;
          cy+=(from.y-to.y)*scale;
        }
        edge.style.setProperty('--sx',cx+'%');
        edge.style.setProperty('--sy',cy+'%');
        edge.style.setProperty('--pain',shield?'54,255,221':fire?'255,118,38':'248,30,69');
        anim?.cancel();
        const opacity=scene.reducedMotion?.14:fire?.42:shield?.57:.82;
        anim=edge.animate([{opacity},{opacity:opacity*.58,offset:.21},{opacity:0}],{duration:fire?330:540,easing:'ease-out'});
      }
    },
    frame(scene,dt) {
      if (!duration) return;
      age+=dt;
      const q=Math.min(1,age/duration);
      uniforms.life.value=(1-q*q)*.98;
      const swell=scene.reducedMotion?0:Math.sin(Math.min(1,q*2.9)*Math.PI);
      arc.scale.setScalar(1+swell*.17);
      source.scale.setScalar(1+swell*.24);
      source.material.opacity=.8*(1-q);
      trail.material.opacity=.67*(1-q)**2;
      if (q>=1) clear();
    },
  };
}
