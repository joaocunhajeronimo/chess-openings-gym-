import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the production build loads correctly inside Capacitor
  // (capacitor:// / https WebView), not only from a root-hosted server.
  base: './',
  plugins: [react()],
})
