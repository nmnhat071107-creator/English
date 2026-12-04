import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Serves app.html at / during `vite dev` and promotes dist/app.html -> dist/index.html
 * after `vite build`, keeping root index.html standalone for direct GitHub Pages hosting.
 */
function standaloneAndViteEntryPlugin() {
  return {
    name: 'standalone-and-vite-entry',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/app.html';
        }
        next();
      });
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const builtApp = path.join(distDir, 'app.html');
      const distIndex = path.join(distDir, 'index.html');
      if (fs.existsSync(builtApp)) {
        fs.renameSync(builtApp, distIndex);
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), standaloneAndViteEntryPlugin()],
  optimizeDeps: {
    esbuildOptions: {
      target: 'esnext',
    },
  },
  build: {
    target: 'esnext',
    rollupOptions: {
      input: 'app.html',
    },
  },
});
