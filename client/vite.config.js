import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // In development, forward every /api request to the Express server.
    // The browser only ever talks to localhost:5173, so there is no CORS to deal with.
    proxy: {
      '/api': 'http://localhost:4000',
    },
    // Lets a Cloudflare quick tunnel (an HTTPS address for testing the camera on a phone)
    // reach the dev server. See "Trying the scanner on a phone" in the README.
    allowedHosts: ['.trycloudflare.com'],
  },
});
