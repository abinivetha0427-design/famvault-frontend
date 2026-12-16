import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// No proxy is needed: the backend allows all origins (CORS is open).
export default defineConfig({
  base: '/famvault-frontend/',
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
});