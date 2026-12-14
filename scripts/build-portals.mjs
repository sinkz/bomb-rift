import { build } from 'vite';
import { fileURLToPath } from 'node:url';
import { basename, resolve, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

// Only ship the assets reachable from index.html. Keep Cloudflare configuration,
// internal previews and promotional material out of both archives.
const root = fileURLToPath(new URL('../', import.meta.url));
const dir = resolve(root,'dist-portals');
for (const mode of ['itch','crazygames']) {
  const outDir = resolve(dir,mode);
  const style = 'body{-webkit-user-select:none;user-select:none}' +
    (mode === 'crazygames' ? '[data-action="fullscreen"]{display:none!important}' : '');
  await build({
    root, mode, base:'./', publicDir:false, logLevel:'error',
    plugins:[{
      // The portal counts unzipped assets. Pack the self-contained
      // C++ rigs losslessly, and give their compressed bytes their own hash.
      name:'portal-rivals', enforce:'pre',
      load(id) {
        const [path, query] = id.split('?');
        if (!query?.includes('url') || !path.endsWith('.glb') ||
            !/\/(lab\/models|src\/assets\/(cast|recital))\//.test(path) ||
            !/^(morthos|vulkar|nyxara|briarok|fulgra|nivor|bronzo|fusel|nacar|urze|voltis|serac|bell|guitar|harp|drum|disc|organ)\.glb$/.test(basename(path))) return;
        const ref = this.emitFile({
          type:'asset',name:basename(path,'.glb')+'.rig',
          source:gzipSync(readFileSync(path),{level:9}),
        });
        return `export default import.meta.ROLLUP_FILE_URL_${ref};`;
      },
    },{
      name:'portal-html',
      transformIndexHtml: {
        order:'pre',
        handler: html => html.replace('/favicon.svg','./favicon.svg')
          .replace('</head>', `<style>${style}</style></head>`),
      },
    }],
    build:{outDir, emptyOutDir:true},
  });
  copyFileSync(resolve(root,'public/favicon.svg'),resolve(outDir,'favicon.svg'));
  const html = readFileSync(resolve(outDir,'index.html'),'utf8');
  if (/(?:src|href)="\//.test(html)) throw Error('Root-relative path in '+mode);
  const files = readdirSync(outDir, { recursive:true }).filter(f=>statSync(resolve(outDir,f)).isFile());
  const sizes = files.map(f=>statSync(resolve(outDir,f)).size);
  const bytes = sizes.reduce((a,b)=>a+b,0);
  if (files.some(f => f.length>240 || !/^(index\.html|favicon\.svg|assets[\\/])/.test(f)) ||
      files.length>1000 || bytes>50000000) throw Error('Unsupported upload in '+mode);
  const zip = resolve(dir,`bomb-rift-${mode}.zip`);
  // Python's zipfile writes portable forward slashes even on Windows.
  execFileSync(process.platform === 'win32' ? 'python' : 'python3',
    ['-m','zipfile','-c',zip,'index.html','favicon.svg','assets'], {cwd:outDir});
  console.log(relative(root,zip),files.length,'files,',bytes,'bytes before compression');
}
