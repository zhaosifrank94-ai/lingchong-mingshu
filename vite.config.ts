import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rawPublicUrl = process.env.VITE_PUBLIC_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || 'http://127.0.0.1:5174';
const publicUrl = rawPublicUrl.startsWith('http') ? rawPublicUrl.replace(/\/$/, '') : `https://${rawPublicUrl.replace(/\/$/, '')}`;

export default defineConfig({
  plugins: [react(), {
    name: 'public-share-metadata',
    transformIndexHtml(html) { return html.replaceAll('__PUBLIC_URL__', publicUrl); },
  }],
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:8788' },
  },
});
