import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Production is GitHub Pages: https://altieri3000.github.io/momo-prototype/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'production' ? '/momo-prototype/' : '/',
  server: { host: true },
  preview: { host: true },
}))
