import { defineConfig } from 'vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
// 🥽 `npm run vr` serves over HTTPS on the local network, because headsets only allow WebXR on secure pages
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'vr' ? [basicSsl()] : [],
  server: { port: 5188, strictPort: false },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
}))
