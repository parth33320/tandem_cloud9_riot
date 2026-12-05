import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src/client') } },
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
    // No source maps in the upload: players' browsers get only minified code, never the readable source.
    devvit({ client: { build: { sourcemap: false } }, server: { build: { sourcemap: false } } }),
  ],
});
