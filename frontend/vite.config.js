import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';

/**
 * Plugin maison : génère dist/sw.js à partir de src/offline/service-worker.js
 * en y injectant la liste de TOUS les fichiers du build (JS, CSS, icônes,
 * futurs modèles .glb d'Aida déposés dans public/models/…).
 * => aucune dépendance externe, aucun CDN, l'app fonctionne 100 % hors ligne.
 */
function serviceWorkerPlugin() {
  const publicDir = resolve(import.meta.dirname, 'public');
  const listPublic = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) return listPublic(full);
      if (name.startsWith('.') || name.startsWith('_') || name.endsWith('.md')) return [];
      return [relative(publicDir, full).split('\\').join('/')];
    });

  return {
    name: 'mission-manche-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = new Set(['./', 'index.html']);
      Object.keys(bundle).forEach((f) => files.add(f));
      listPublic(publicDir).forEach((f) => files.add(f));
      files.delete('sw.js');
      // three.js (chunk ModelViewer) n'est précaché que si Aida a livré des modèles .glb
      const hasModels = [...files].some((f) => f.endsWith('.glb') || f.endsWith('.gltf'));
      if (!hasModels) [...files].filter((f) => /ModelViewer-/.test(f)).forEach((f) => files.delete(f));
      const manifest = [...files].sort();
      const version = createHash('sha256').update(manifest.join('|') + Date.now()).digest('hex').slice(0, 12);
      const source = readFileSync(resolve(import.meta.dirname, 'src/offline/service-worker.js'), 'utf8')
        .replace('self.__PRECACHE_MANIFEST__', JSON.stringify(manifest))
        .replace('__SW_VERSION__', version);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: './',
    plugins: [react(), serviceWorkerPlugin()],
    server: {
      port: 5173,
      host: true,
      proxy: {
        // Backend Spring Boot de Sidi Ahmed (utilisé quand VITE_API_MODE=real)
        '/api': { target: env.VITE_BACKEND_URL || 'http://localhost:8080', changeOrigin: true },
      },
    },
    preview: { port: 4173, host: true },
    build: { chunkSizeWarningLimit: 900 },
    test: {
      environment: 'jsdom',
      setupFiles: ['./tests/setup.js'],
      include: ['tests/**/*.test.{js,jsx}'],
    },
  };
});
