import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// Production is GitHub Pages: https://altieri3000.github.io/momo-prototype/
// V2 is a second entry at /momo-prototype/v2/
// V3 is a third entry at /momo-prototype/v3/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'production' ? '/momo-prototype/' : '/',
  server: { host: true },
  preview: { host: true },
  build: {
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        v2: resolve('v2/index.html'),
        v3: resolve('v3/index.html'),
      },
    },
  },
}))
