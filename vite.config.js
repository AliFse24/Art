import { defineConfig } from 'vite';

export default defineConfig({
  base: '/Art/',
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});