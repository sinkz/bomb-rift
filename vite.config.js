import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream';
import { defineConfig } from 'vite';

// The review pages already contain their final JS, fonts, models and video.
// Vite's HTML transform would parse up to 98 MB per request, inject HMR and
// split the offline game's module out of its single-file build.
const pages = new Set(['BOMB-RIFT', 'MODELOS-3D', 'ELENCO-3D', 'ENCONTROS', 'RELATORIO-VISUAL']
  .map(name => '/standalone/' + name + '.html'));
pages.add('/shots/cancao/TODAS-AS-CENAS.html');
pages.add('/shots/cancao/INSTRUMENTOS.html');

export default defineConfig({
  // Scan the source entry points only. Portable HTMLs hold hundreds of MB
  // of embedded media. They have no dependencies for Vite to discover.
  optimizeDeps: { entries: ['*.html', 'qa/*.html'] },
  server: { watch: { ignored: ['**/shots/**', '**/standalone/**', '**/dist-cloudflare/**'] } },
  plugins: [{
    name: 'bomb-rift-offline-preview',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?', 1)[0];
        if (!pages.has(path) || !['GET', 'HEAD'].includes(req.method)) return next();
        const file = createReadStream(new URL('.' + path, import.meta.url));
        file.once('error', error => {
          if (!res.headersSent) next(error);
        });
        file.once('open', () => {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          if (req.method === 'HEAD') {
            file.destroy();
            return res.end();
          }
          pipeline(file, res, () => {});
        });
      });
    },
  }],
});
