// Build the lab in isolation. No input mesh or running game is needed.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
const cache=join(tmpdir(),'bomb-rift-model-lab');
mkdirSync(cache,{recursive:true});
const windows=process.platform==='win32';
const exe=join(cache,windows?'forge.exe':'forge');
const local=join(process.env.LOCALAPPDATA||cache,'BombRift','compilers','llvm-mingw-20261202-ucrt-x86_64','bin','clang++.exe');
const cxx=process.env.CXX || (windows && existsSync(local)?local:'clang++');
function run(file,args){
  const {error,status}=spawnSync(file,args,{cwd:here,stdio:'inherit'});
  if(error)throw error;
  if(status!==0)process.exit(status??1);
}
run(cxx,['-std=c++26',process.env.LAB_FAST?'-O0':'-O2','-Wall','-Wextra','-Wpedantic',
  ...(windows?['-static']:[]),'native/main.cpp','-o',exe]);
run(exe,['models',...process.argv.slice(2)]);
