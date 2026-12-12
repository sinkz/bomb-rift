import * as THREE from 'three';

// World-space spell fragments share two draw calls. Vertices are painted
// once and their instance rows are overwritten in place, even at full density.
function instances(group,geometry,capacity) {
  const pos=geometry.getAttribute('position'), normal=geometry.getAttribute('normal');
  const colors=[];
  for (let i=0;i<pos.count;i++) {
    const lit=.72+.19*normal.getY(i)-.14*normal.getX(i)+.28*pos.getY(i);
    colors.push(lit,lit,lit+.078);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const material=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.setColorAt(0,new THREE.Color());
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.count=0;
  mesh.frustumCulled=false;
  group.add(mesh);
  return mesh;
}

export class SpellField {
  constructor(scene) {
    this.group=new THREE.Group();
    this.group.name='spell-fragments';
    scene.add(this.group);
    this.bars=instances(this.group,new THREE.BoxGeometry(1,1,1),540);
    this.gems=instances(this.group,new THREE.OctahedronGeometry(.5),304);
    this.dummy=new THREE.Object3D();
    this.up=new THREE.Vector3(0,1,0);
    this.dir=new THREE.Vector3();
    this.tint=new THREE.Color();
  }
  begin(game) {
    this.group.position.set(-(game.width-1)/2,0,-(game.height-1)/2);
    this.bars.count=this.gems.count=0;
  }
  place(batch,color) {
    const i=batch.count;
    if (i>=batch.instanceMatrix.count) return;
    this.dummy.updateMatrix();
    batch.setMatrixAt(i,this.dummy.matrix);
    batch.setColorAt(i,this.tint.set(color));
    batch.count++;
  }
  piece(shape,x,y,z,w,h,d,color,tilt=0,spin=0,lean=0) {
    if (w<=.001 || h<=.001 || d<=.001) return;
    this.dummy.position.set(x,y,z);
    this.dummy.rotation.set(tilt,spin,lean,'YXZ');
    this.dummy.scale.set(w,h,d);
    this.place(shape==='gem'?this.gems:this.bars,color);
  }
  line(x1,y1,z1,x2,y2,z2,w,color,taper=false) {
    if (w<.002) return;
    const {dir,dummy}=this;
    dir.set(x2-x1,y2-y1,z2-z1);
    const len=dir.length();
    if (len<.002) return;
    dummy.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);
    dummy.quaternion.setFromUnitVectors(this.up,dir.multiplyScalar(1/len));
    dummy.scale.set(w,len+.014,w);
    this.place(taper?this.gems:this.bars,color);
  }
  polygon(x,y,z,r,count,angle,width,color,tilt=0) {
    const step=Math.PI*2/count;
    for (let i=0;i<count;i++) {
      const a=angle+i*step,b=a+step;
      this.line(x+Math.cos(a)*r,y+Math.sin(a)*tilt,z+Math.sin(a)*r,
        x+Math.cos(b)*r,y+Math.sin(b)*tilt,z+Math.sin(b)*r,width,color);
    }
  }
  end() {
    for (const mesh of [this.bars,this.gems]) {
      mesh.visible=mesh.count>0;
      if (!mesh.visible) continue;
      for(const attribute of [mesh.instanceColor,mesh.instanceMatrix]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0,mesh.count*attribute.itemSize);
        attribute.needsUpdate=true;
      }
    }
  }
}
