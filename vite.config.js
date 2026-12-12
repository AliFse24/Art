import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  // Relative asset URLs work both at the domain root and under /Art/ on GitHub Pages.
  base: './',
  plugins: [viteSingleFile({ removeViteModuleLoader: true })],
  esbuild: { legalComments: 'none', drop: ['debugger'] },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: 'esbuild',
    sourcemap: false,
    assetsInlineLimit: 100000000
  }
});
