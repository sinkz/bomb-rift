import * as T from 'three';

// One small shared texture. The depth test hides the light when its source
// turns behind the instrument. All anchor positions are in C++ joint space.
let sparkle;
function flare() {
  if (sparkle) return sparkle;
  const side=128, pixels=new Uint8Array(side*side*4);
  for (let i=0;i<side*side;i++) {
    const x=Math.abs((i%side+.5)/64-1), y=Math.abs((Math.floor(i/side)+.5)/64-1);
    const r=Math.hypot(x,y), core=Math.max(0,1-r);
    const rays=core**3*Math.exp(-92*Math.min(x,y));
    pixels.set([255,255,255,Math.min(255,255*(core**5+1.4*rays))],i*4);
  }
  sparkle=new T.DataTexture(pixels,side,side);
  sparkle.magFilter=T.LinearFilter;
  sparkle.minFilter=T.LinearMipmapLinearFilter;
  sparkle.generateMipmaps=true;
  sparkle.needsUpdate=true;
  return sparkle;
}

const additive={transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false};
export function recitalLight(id,model) {
  const lights=[];
  function spark(joint,point,color,size) {
    const sprite=new T.Sprite(new T.SpriteMaterial({...additive,map:flare(),color}));
    model.getObjectByName(joint).add(sprite);
    sprite.position.set(...point);
    sprite.scale.setScalar(size);
    return sprite;
  }
  if (id==='guitar') {
    const note=spark('Phoenix',[0,0,.255],0xffcd73,.71);
    const heart=spark('Phoenix',[-.34,0,.27],0xff6f23,1.51);
    lights.push(beat=>{
      const u=(beat*2)%1;
      note.position.x=-.51+3.38*u;
      note.position.y=(Math.floor(beat*2)%6-2.5)*.036;
      note.material.opacity=.88*Math.sin(u*Math.PI);
      heart.material.opacity=.23+.41*Math.exp(-6*(beat%1));
    });
  }
  for (const [i,side] of ['L','R'].entries()) {
    if (id==='harp') {
      // These two joints travel down the plucked strings in the Solo clip.
      spark('Harmonic'+side,[0,0,.038],0x66fff7,.87);
    }
    if (id==='bell') {
      const bead=spark('Clapper'+side,[0,-.741,.107],0xec8cff,.96);
      lights.push(beat=>bead.material.opacity=.22+.73*Math.max(0,Math.cos((beat+i)*Math.PI))**2);
    }
    if (id==='drum') {
      const wave=new T.Mesh(new T.RingGeometry(.929,1,48),
        new T.MeshBasicMaterial({...additive,color:0xfff7bb}));
      model.getObjectByName('BloomTom'+side).add(wave);
      wave.rotation.x=-Math.PI/2;
      wave.position.y=.324;
      lights.push(beat=>{
        const u=Math.min(1,(beat+i)%2*1.6);
        wave.scale.setScalar(.071+.44*(1-(1-u)**3));
        wave.material.opacity=(1-u)*.83;
      });
    }
    if (id==='disc') {
      const needle=spark('Console'+side,[i?.438:-.438,.296,.193],0xff58c9,.48);
      lights.push(beat=>needle.material.opacity=.37+.57*Math.exp(-5*((beat*2+i*.5)%1)));
    }
    if (id==='organ') {
      for (let j=0;j<3;j++) {
        const key=spark('Triad'+side+j,[.194*(j-1),.246,.295],0x56edff,.71);
        lights.push(()=>key.material.opacity=Math.min(1,-key.parent.position.y/.057));
      }
      for (let j=0;j<4;j++) {
        const mouth=spark('Resonator'+side+j,[0,3.22-j*.436,0],0x68dfff,1.03);
        lights.push(()=>mouth.material.opacity=T.MathUtils.smoothstep(mouth.parent.scale.y,.9,1.08)*.87);
      }
    }
  }
  return beat=>{ for(const update of lights) update(beat); };
}
