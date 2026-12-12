import * as THREE from 'three';

// Small hard-edged painted highlights keep the silhouette readable at play
// distance. The face and clothing have independent albedos and shared light.
export function enamel(material) {
  material.flatShading=false;
  material.roughness=.51;
  material.customProgramCacheKey=()=>'spark-enamel';
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=1.-clamp(abs(normal.z),0.,1.);
      float shine=smoothstep(.938,.953,dot(normal,normalize(vec3(-.41,.44,.81))));
      float sky=smoothstep(-.1,.82,normal.y);
      outgoingLight *= mix(vec3(.76,.67,.79), vec3(1.07,1.,.97), sky);
      outgoingLight += diffuseColor.rgb*.09;
      outgoingLight += mix(vec3(.43,.34,.65),vec3(1.,.89,.51),sky)*smoothstep(.64,.94,edge)*.70;
      outgoingLight += .34*shine*diffuseColor.rgb;
      #include <opaque_fragment>
    `);
  };
  return material;
}

// Three longitudinal folds. Bending starts at the knot, and phase lags
// from root to free end. Positions are local to the moving neck joint.
export function ribbon(parent,sign) {
  const geometry=new THREE.BufferGeometry();
  const steps=10;
  const vertices=new THREE.BufferAttribute(new Float32Array((steps+1)*4*3),3);
  vertices.setUsage(THREE.DynamicDrawUsage);
  const colors=[],indices=[];
  const palette=sign===1 ? [0x8e112f,0xe12116,0xff3919,0xff8a3e] : [0x760f2d,0xb01c26,0xf42616,0xff5c2a];
  for (let i=0;i<=steps;i++) for (let k=0;k<4;k++) {
    const index=i*4+k,shade=new THREE.Color(palette[k]);
    shade.multiplyScalar(i===0?.39:i===steps?.85:1);
    colors.push(shade.r,shade.g,shade.b);
    if (k<3 && i<steps) indices.push(index,index+4,index+1,index+1,index+4,index+5);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',vertices);
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.frustumCulled=false;
  const fold=[-1,-.38,.68,1];
  mesh.userData.wave=(time,speed,dash)=>{
    for (let i=0;i<=steps;i++) {
      const u=i/steps;
      const offset=u*6.92-time*6.8+sign*.82;
      const wave=Math.sin(offset)*(.064+speed*.039+dash*.06);
      const y=(wave+sign*(.091+.022*u)+.02)*u;
      const spread=(1.05-.74*u*u)*.084;
      for (let k=0;k<4;k++) {
        const v=fold[k],cut=i===steps && k===1?.062:0;
        vertices.setXYZ(i*4+k,sign*.018+u*.035*Math.cos(offset)+v*v*.024,y+v*spread,
          -u*(sign>0?.655:.725)+cut-.03*v*u);
      }
    }
    vertices.needsUpdate=true;
  };
  mesh.userData.wave(0,0,0);
  parent.add(mesh);
  return mesh;
}

// An inverted hull is only useful close up. Do not multiply the arena draws.
let previewInk;
export function inkPreview(body,eyes) {
  const ink=previewInk??=new THREE.ShaderMaterial({
    side:THREE.BackSide,
    vertexShader:`void main() {
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.xyz+=normalize(normalMatrix*normal)*.009;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`void main(){
      gl_FragColor=vec4(.005,.004,.029,1.);
      #include <colorspace_fragment>
    }`,
  });
  const pieces=[];
  body.traverse(p=>{
    if (p.isMesh && p.parent!==eyes && p.material.isMeshStandardMaterial) pieces.push(p);
  });
  for (const piece of pieces) piece.add(new THREE.Mesh(piece.geometry,ink));
}
