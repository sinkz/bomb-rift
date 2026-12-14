// Build the lab in isolation. No input mesh or running game is needed.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cast } from './catalog.js';
const here=dirname(fileURLToPath(import.meta.url));
const cache=join(tmpdir(),'bomb-rift-model-lab');
mkdirSync(cache,{recursive:true});
const windows=process.platform==='win32';
const roster=process.argv.includes('--campaign');
const recital=process.argv.includes('--recital');
if (roster && recital) throw Error('Choose campaign or recital.');
const tool=roster?'campaign':recital?'recital':'forge';
const exe=join(cache,windows?tool+'.exe':tool);
const local=join(process.env.LOCALAPPDATA||cache,'BombRift','compilers','llvm-mingw-20261202-ucrt-x86_64','bin','clang++.exe');
const cxx=process.env.CXX || (windows && existsSync(local)?local:'clang++');
function run(file,args){
  const {error,status}=spawnSync(file,args,{cwd:here,stdio:'inherit'});
  if(error)throw error;
  if(status!==0)process.exit(status??1);
}
// The only game data needed by the sculptor is a four-bar rhythm chart.
// Emit plain numbers, so the forge and the gallery use the very same hits.
const charts=cast.map(({notes,bpm})=>'    {'+bpm+', {' + notes.join(',')+',64}}').join(',\n');
writeFileSync(join(cache,'timing.hpp'),
  '#pragma once\nnamespace forge {\nstruct Chart { int bpm; int notes[65]; };\n'+
  'constexpr Chart charts[]{\n'+charts+'\n};\n}\n');
run(cxx,['-std=c++26','-I',cache,process.env.LAB_FAST?'-O0':'-O2','-Wall','-Wextra','-Wpedantic',
  ...(windows?['-static']:[]),roster?'native/campaign.cpp':recital?'native/recital.cpp':'native/main.cpp','-o',exe]);
run(exe,[roster?'../src/assets/cast':recital?'../src/assets/recital':'models',
  ...process.argv.slice(2).filter(arg=>arg!=='--campaign' && arg!=='--recital')]);
