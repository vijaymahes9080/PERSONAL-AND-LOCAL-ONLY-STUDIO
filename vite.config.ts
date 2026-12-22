import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const base =
    process.env.VITE_BASE_PATH ??
    (mode === 'pages' ? '/PERSONAL-AND-LOCAL-ONLY-STUDIO/' : './');

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: [
          'icons/favicon.svg',
          'icons/apple-touch-icon.png',
          'icons/pwa-192x192.png',
          'icons/pwa-512x512.png',
          'icons/maskable-512x512.png',
        ],
        manifest: {
          name: 'Personal and Local Only Studio',
          short_name: 'Local Studio',
          description:
            'Privacy-first, offline-capable, browser-native professional photo editing studio. Zero uploads, zero tracking.',
          theme_color: '#111216',
          background_color: '#0b0c0f',
          display: 'standalone',
          start_url: '.',
          scope: '.',
          icons: [
            {
              src: 'icons/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'icons/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: 'icons/maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,svg,png,jpg,woff2}'],
          globIgnores: ['**/*.wasm', '**/models/**'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          navigateFallback: 'index.html',
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\.wasm(\?.*)?$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'studio-wasm-decoders-v1',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 60 * 60 * 24 * 60,
                },
                cacheableResponse: { statuses: [200] },
              },
            },
            {
              urlPattern: /\/models\/.+\.onnx(\?.*)?$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'studio-ai-models-v1',
                expiration: {
                  maxEntries: 6,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: { statuses: [200] },
              },
            },
          ],
        },
      }),
    ],
    worker: {
      format: 'es',
    },
    optimizeDeps: {
      exclude: ['libheif-js', '@wasmedia/wlibraw', 'onnxruntime-web'],
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      target: 'es2022',
      assetsInlineLimit: 4096,
      rollupOptions: {
        output: {
          manualChunks: (id) => {
            if (id.includes('node_modules/react') || id.includes('node_modules/zustand')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/jszip')) {
              return 'vendor-zip';
            }
            if (id.includes('node_modules/zod')) {
              return 'vendor-schema';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: false,
    },
    preview: {
      port: 4173,
      strictPort: false,
    },
  };
});
