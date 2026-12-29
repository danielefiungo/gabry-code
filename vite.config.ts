import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// base './' = percorsi relativi: il sito funziona in qualunque sottocartella di GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [svelte()],
  build: { target: 'es2022', assetsInlineLimit: 60_000, chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'] },
});
