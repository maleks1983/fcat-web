import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// In development the backend (fcat, Spring Boot) runs separately; /api is proxied to it so the
// browser sees one origin and no CORS setup is needed. BACKEND_URL overrides the address.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.BACKEND_URL || 'http://localhost:8080';

  return {
    plugins: [react()],
    server: {
      port: 5180,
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
