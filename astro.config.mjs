import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  // Keep fonts as local files: the offline desktop CSP intentionally forbids data: fonts.
  vite: { build: { assetsInlineLimit: 0 } },
  server: { host: '127.0.0.1', port: 4321 },
});
