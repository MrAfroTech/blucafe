import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Page titles, descriptions and schema.org JSON-LD are written into the static
// HTML by scripts/prerender.mjs (from src/data/seo.js) after the build.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
});
