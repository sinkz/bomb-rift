// Optional headless export of the same GLBs available from the viewer.
import { mkdir,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cast } from './catalog.js';
import { exportThree } from './three/export.js';

globalThis.FileReader??=class {
  readAsArrayBuffer(blob){
    blob.arrayBuffer().then(bytes=>{this.result=bytes;this.onloadend?.();});
  }
};
const out='shots/cpp26/three';
await mkdir(out,{recursive:true});
for(const guardian of cast){
  if(process.argv.length>2&&!process.argv.slice(2).includes(guardian.key))continue;
  const buffer=Buffer.from(await exportThree(guardian.index));
  const path=join(out,guardian.key+'.glb');
  await writeFile(path,buffer);
  console.log(path,(buffer.length/1e6).toFixed(2)+' MB');
}
