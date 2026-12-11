import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // relative Pfade, damit der Build auch unter einem Unterpfad läuft
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Insel 2026',
        short_name: 'Insel 2026',
        description: 'Mein Jahr als gemütliche Insel',
        lang: 'de',
        start_url: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fff8e4',
        theme_color: '#3b8fe3',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
    }),
  ],
  server: { host: false },
})
