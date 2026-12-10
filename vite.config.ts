import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { tablerIconsPerFile } from './vite-plugins/tablerIcons.ts';

// In development the backend (fcat, Spring Boot) runs separately; /api is proxied to it so the
// browser sees one origin and no CORS setup is needed. BACKEND_URL overrides the address.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.BACKEND_URL || 'http://localhost:8080';

  return {
    plugins: [tablerIconsPerFile(), react()],
    optimizeDeps: {
      // Icons are imported one file each (see vite-plugins/tablerIcons.ts); never pre-bundle
      // the whole ~5 MB icon barrel.
      exclude: ['@tabler/icons-react'],
    },
    server: {
      port: 5180,
      strictPort: true,
      host: true,
      proxy: {
        '/api': { target: backend, changeOrigin: true },
        '/uploads': { target: backend, changeOrigin: true },
      },
    },
    // `npm run serve`: the production build served on the LAN, for other devices. Same /api
    // proxy as dev, but minified bundles, so a phone or another PC loads a few files, not hundreds.
    preview: {
      port: 5181,
      strictPort: true,
      host: true,
      proxy: {
        '/api': { target: backend, changeOrigin: true },
        '/uploads': { target: backend, changeOrigin: true },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 1200,
    },
  };
});
