import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs work both at the domain root and under /Art/ on GitHub Pages.
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
