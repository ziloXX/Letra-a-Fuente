import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

/** Nombre del archivo aparte que abre las fotos de iPhone (lleva libheif adentro, ~1,4 MB). */
const HEIC_CHUNK = 'heic2any';

/**
 * Archivos que no se guardan de antemano para usar sin conexión: los mapas de depuración,
 * las tipografías .woff (los navegadores actuales usan .woff2) y el conversor de fotos de
 * iPhone, que solo se descarga si alguien abre una foto así.
 */
function isPrecached(file: string): boolean {
  if (file === 'sw.js' || file.endsWith('.map') || /\.woff$/.test(file)) return false;
  return !file.includes(HEIC_CHUNK);
}

/**
 * Completa `sw.js` con la lista de archivos publicados (app, tipografías y plantillas)
 * y una versión que cambia con el contenido, para que el modo sin conexión se actualice solo.
 */
function offlinePrecache(): Plugin {
  let outDir = 'dist';
  return {
    name: 'offline-precache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js');
      const files = listFiles(outDir)
        .map((f) => relative(outDir, f).split(sep).join('/'))
        .filter(isPrecached)
        .sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(outDir, f)));
      const sw = readFileSync(swPath, 'utf8')
        .replace("'__PRECACHE_MANIFEST__'", JSON.stringify(files))
        .replace('__PRECACHE_VERSION__', hash.digest('hex').slice(0, 12));
      writeFileSync(swPath, sw);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), offlinePrecache()],
  worker: {
    format: 'es',
  },
  build: {
    rollupOptions: {
      output: {
        // El conversor de fotos de iPhone va en su propio archivo, fácil de reconocer y reemplazar
        manualChunks(id) {
          if (/[\\/]node_modules[\\/]heic2any[\\/]/.test(id)) return HEIC_CHUNK;
          return undefined;
        },
      },
    },
  },
});
