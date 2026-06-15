import { defineConfig } from 'vite';

// Static HTML/CSS/JS configuration
export default defineConfig({
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  server: {
    port: 3000,
    open: true,
  },
});
