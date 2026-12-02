import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/react/') || id.includes('/node_modules/react-dom/')) {
            return 'react-vendor'
          }
          if (id.includes('/node_modules/three/')) {
            return 'three'
          }
        },
      },
    },
  },
  server: {
    port: Number(process.env.PORT) || 5173,
    // Mirror production: nginx proxies /api to the contact service, so in dev
    // Vite does the same. The frontend then talks same-origin in both places —
    // no VITE_CONTACT_API to set, and no CORS in the loop locally.
    proxy: {
      '/api': {
        target: process.env.API_ORIGIN || 'http://localhost:8000',
        changeOrigin: true,
        // Shared cursors: /api/presence is a WebSocket on the same service.
        ws: true,
      },
    },
  },
})
