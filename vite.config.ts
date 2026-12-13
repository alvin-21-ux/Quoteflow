import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// QuoteFlow is a static single-page app. It uses hash-based routing (#/quotes),
// so no server-side redirect rules are needed on Cloudflare Pages.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
