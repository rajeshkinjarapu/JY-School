import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // White-label branding. Override VITE_SCHOOL_SHORT_NAME in .env
  const schoolShortName = (env.VITE_SCHOOL_SHORT_NAME || '').trim() || 'Rajesh SaaS Cloud'

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        // Replace the static <title> in index.html with the configured school name.
        name: 'branding-html-title',
        transformIndexHtml(html: string) {
          return html.replace(/<title>.*?<\/title>/, `<title>${schoolShortName}</title>`)
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
          globIgnores: [
            '**/vendor-pdf-*.js',
            '**/vendor-excel-*.js',
            '**/vendor-math-*.js',
            '**/vendor-charts-*.js',
            '**/KaTeX_*.*',
            '**/*.map'
          ],
          runtimeCaching: [
            {
              urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|woff2?|ttf)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'static-media-cache',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
          ],
        },
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
        manifest: {
          id: '/',
          name: `${schoolShortName} Management`,
          short_name: schoolShortName,
          description: 'Manage grades, attendance, and payments in real-time.',
          theme_color: '#243e8b',
          background_color: '#ffffff',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          prefer_related_applications: false,
          icons: [
            {
              src: '/logo.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any maskable'
            },
            {
              src: '/logo.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable'
            },
            {
              src: '/logo.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/logo.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            }
          ]
        }
      })
    ],
    build: {
      outDir: 'dist',
      minify: 'oxc', // Vite 8 default — esbuild is no longer built-in
      cssMinify: true,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          // Vite 8 (rolldown) requires manualChunks as a function, not an object
          manualChunks: (id: string) => {
            if (id.includes('node_modules')) {
              // Split large libraries into separate chunks for better caching
              if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-')) {
                return 'vendor-charts';
              }
              if (id.includes('jspdf') || id.includes('jspdf-autotable')) {
                return 'vendor-pdf';
              }
              if (id.includes('node_modules/xlsx')) {
                return 'vendor-excel';
              }
              if (id.includes('katex')) {
                return 'vendor-math';
              }
              if (id.includes('socket.io-client') || id.includes('engine.io-client')) {
                return 'vendor-socket';
              }
              if (id.includes('node_modules/moment') || id.includes('date-fns')) {
                return 'vendor-date';
              }
              if (id.includes('@tanstack/react-query')) {
                return 'vendor-query';
              }
              if (id.includes('react-dom') || id.includes('react-router-dom') || id.includes('react/')) {
                return 'vendor-react';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('pdfjs-dist') || id.includes('mammoth') || id.includes('html2canvas')) {
                return 'vendor-document-processing';
              }
              // All other node_modules into a common vendor chunk
              return 'vendor-common';
            }
          },
        },
      },
    },
    server: { proxy: { '/api': 'http://localhost:5000', '/uploads': 'http://localhost:5000' } },
  }
})
