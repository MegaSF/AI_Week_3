import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: 'assets',
  build: {
    assetsInlineLimit: 0,
  },
});
