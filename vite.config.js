import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  // Relative assets let the same build work at a domain root or a Pages subpath.
  base: './',
  build: mode === 'standalone' ? {
    outDir: 'dist-standalone',
    rolldownOptions: { output: { codeSplitting: false } },
  } : {},
}));
