import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';

export default defineConfig({
  root: path.resolve(import.meta.dirname, 'src/client'),
  publicDir: path.resolve(import.meta.dirname, 'public'),
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src/client') } },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
  },
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/client'),
    emptyOutDir: true,
    sourcemap: false,
  },
  plugins: [
    // File-based routes in src/client/routes; the route tree is generated (don't edit routeTree.gen.ts).
    tanstackRouter({
      target: 'react',
      routesDirectory: path.resolve(import.meta.dirname, 'src/client/routes'),
      generatedRouteTree: path.resolve(import.meta.dirname, 'src/client/routeTree.gen.ts'),
      autoCodeSplitting: true,
    }),
    react(),
    tailwind(),
  ],
});
