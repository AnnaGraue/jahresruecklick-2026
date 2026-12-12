import react from '@vitejs/plugin-react'
import { rename } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

/**
 * Eigener Build für das Geschenk-Spiel „Unsere Insel“.
 * Landet in dist-geschenk/ und enthält nichts aus dem privaten Jahres-Journal.
 */
export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'geschenk-index',
      apply: 'build',
      async closeBundle() {
        const dir = resolve(__dirname, 'dist-geschenk')
        await rename(resolve(dir, 'unsere-insel.html'), resolve(dir, 'index.html')).catch(() => undefined)
      },
    },
  ],
  build: {
    outDir: 'dist-geschenk',
    emptyOutDir: true,
    rollupOptions: { input: resolve(__dirname, 'unsere-insel.html') },
  },
  server: { host: false, open: false },
})
