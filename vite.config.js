import { defineConfig, loadEnv } from 'vite';
import createVuePlugin  from '@vitejs/plugin-vue';
import commonjs from 'vite-plugin-commonjs';
import { fileURLToPath, URL } from 'node:url';
import { cspReportOnlyPlugin } from './eperusteet-frontend-utils/vue/src/plugins/vite-plugin-csp-report-only.js';
import tailwindcss from '@tailwindcss/vite';
// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {

  const env = loadEnv(mode, process.cwd(), '');
  const eperusteetService = env.EPERUSTEET_SERVICE || 'http://localhost:8080';

  return {
    base: env.NODE_ENV === 'production' ? '/eperusteet-amosaa-service/ui' : '/',
    plugins: [
      cspReportOnlyPlugin(),
      createVuePlugin(),
      commonjs(),
      tailwindcss(),
    ],
    define: {
      'process.env.BUILD': JSON.stringify(env.BUILD), // Define the BUILD environment variable
    },
    css: {
      preprocessorOptions: {
        scss: {
          quietDeps: true,
          silenceDeprecations: ['legacy-js-api', 'import'],
        },
      },
    },
    resolve: {
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue'],
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@shared': fileURLToPath(new URL('./eperusteet-frontend-utils/vue/src', import.meta.url)),
        '@assets': fileURLToPath(new URL('./eperusteet-frontend-utils/vue/public', import.meta.url)),
        '&': fileURLToPath(new URL('./tests', import.meta.url)),
        '~': fileURLToPath(new URL('./node_modules', import.meta.url)),
      },
      dedupe: ['vue', 'primevue'],
    },
    server: {
      port: 9002,
      proxy: {
        '/eperusteet-amosaa-service': {
          target: 'http://localhost:8082',
          secure: false,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('Caller-Id', '1.2.246.562.10.00000000001.eperusteet');
            });
          },
        },
        '/eperusteet-service': {
          target: eperusteetService,
          secure: false,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('Caller-Id', '1.2.246.562.10.00000000001.eperusteet');
            });
          },
        },
      },
    },
  };
});
