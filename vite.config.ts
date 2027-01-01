import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

declare const process: { env: Record<string, string | undefined> };

const appVersion = process.env.npm_package_version || '0.0.1';

export default defineConfig(({ command }) => {
  const base = command === 'serve' ? '/' : process.env.VITE_BASE || '/Gymzo/';

  return {
    base,
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    server: {
      host: true,
      port: 5173,
      strictPort: false,
    },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: [
          'favicon.svg',
          'icons/icon-192.png',
          'icons/icon-512.png',
          'icons/icon-maskable-512.png',
          'icons/apple-touch-icon.png',
        ],
        manifest: {
          name: 'GymZo — برنامه و همراه باشگاهی',
          short_name: 'GymZo',
          description: 'وب‌اپلیکیشن باشگاهی آفلاین با برنامه هفتگی، تایمر استراحت، تقویم شمسی و پلیر اختصاصی ویدیو',
          lang: 'fa',
          dir: 'rtl',
          theme_color: '#070807',
          background_color: '#070807',
          display: 'standalone',
          orientation: 'portrait',
          start_url: base,
          scope: base,
          icons: [
            {
              src: 'icons/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'icons/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          globIgnores: ['**/version.json'],
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\/version\.json(?:\?.*)?$/,
              handler: 'NetworkOnly',
            },
          ],
        },
      }),
    ],
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      chunkSizeWarningLimit: 900,
    },
  };
});
