import { outlineGuardian } from './guardian-outline.js';
import { StagePerformance } from './stage-performance.js';
import * as THREE from 'three';

// The imported silhouettes include bells, legs, antlers and capes of very
// different widths. Only the arena uses these heights. Keep the atlas fit.
export const ARENA_HEIGHT = {
  morthos: 3.54, vulkar: 3.82, nyxara: 4.12,
  briarok: 3.76, fulgra: 3.36, nivor: 4.24,
  bronzo: 2.87, fusel: 2.93, nacar: 2.97, urze: 2.86, voltis: 2.92, serac: 3.09,
};

// The same stipple is used for the painted surface and its outline. Discard
// in view space only where the enemy is between the camera and the player.
function windowCut(shader,hero,isLine=false) {
  shader.uniforms.riftHero={value:hero};
  shader.vertexShader='varying vec3 riftView;\n'+shader.vertexShader
    .replace('#include <project_vertex>','#include <project_vertex>\nriftView=mvPosition.xyz;');
  shader.fragmentShader='varying vec3 riftView;\nuniform vec3 riftHero;\n'+shader.fragmentShader
    .replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      vec3 sparkDelta = riftView - (viewMatrix * vec4(riftHero + vec3(0.,.8,0.),1.)).xyz;
      float cut = length(sparkDelta.xy * vec2(1.22,.96));
      if (sparkDelta.z > -.48 && cut < 1.) {
        float grain = fract(52.982 * fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
        if (grain > ${isLine?'0.0':'.07'} + .93 * smoothstep(.64,1.,cut)) discard;
      }
    `);
}

export function arenaFinish(material, hero, color) {
  const rim = new THREE.Color(color);
  material.fog=false;
  material.metalness=Math.min(.36,material.metalness);
  // Recital close-ups use the same painted-metal finish in an isolated scene.
  material.customProgramCacheKey = () => hero ? 'rift-charged-armour-v2' : 'rift-recital-v1';
  material.onBeforeCompile = shader => {
    if (hero) windowCut(shader,hero);
    shader.uniforms.riftRim = { value: rim };
    shader.fragmentShader = 'uniform vec3 riftRim;\n' + shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        float rim = 1. - clamp(abs(normal.z), 0., 1.);
        float glint = smoothstep(.46, .92, rim);
        float spec = smoothstep(.906,.938,dot(normal,normalize(vec3(.44,.55,.72))));
        outgoingLight *= mix(vec3(.65,.62,.85),vec3(1.03),smoothstep(-.45,.61,normal.y));
        outgoingLight += (.19 + rim*.26 + .48*spec) * diffuseColor.rgb;
        outgoingLight += mix(riftRim,vec3(1.),.22)*glint*${hero?'.94':'.35'};
        #include <opaque_fragment>
      `);
  };
}

export function fitGuardian(actor, hero, duel) {
  const height = ARENA_HEIGHT[actor.key] * (duel ? 1 : .91);
  actor.arenaScale = height / actor.floorHeight;
  actor.root.scale.setScalar(actor.arenaScale);
  actor.root.userData.labelHeight = height + .36;
  outlineGuardian(actor,hero,windowCut);
  if (!actor.native) actor.instrument=new StagePerformance(actor,hero,windowCut);
  for (const material of actor.surfaces.values()) {
    if (actor.key==='nivor' && /armor|fur/.test(material.name)) {
      material.color.multiplyScalar(.72);
      if (/armor[02]|fur[02]/.test(material.name)) material.color.multiply(new THREE.Color(0x8ec4ff));
    }
    if (actor.key==='briarok' && /petal/.test(material.name)) material.color.r*=1.48;
    arenaFinish(material,hero,actor.tint);
  }
}
