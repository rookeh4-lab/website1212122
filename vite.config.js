import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5352',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5352',
        changeOrigin: true,
      },
    },
  },
  build: {
    sourcemap: false, // Prevent exposure of source code in production
    minify: 'esbuild',
    target: 'es2020',
    chunkSizeWarningLimit: 1000,
  },
});
