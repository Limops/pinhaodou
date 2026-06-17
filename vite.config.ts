import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const root = path.resolve(__dirname, '..');
const stubSiteAnalytics = path.resolve(__dirname, 'src/stubs/siteAnalytics.ts');

/** 开源版不打包主站 API / 统计依赖 */
function stubCoreModules(): Plugin {
  return {
    name: 'stub-core-modules',
    resolveId(source, importer) {
      if (!importer) return null;
      const fromCoreUtils = importer.replace(/\\/g, '/').includes('/src/utils/');
      if (fromCoreUtils && (source === './siteAnalytics' || source.endsWith('/siteAnalytics'))) {
        return stubSiteAnalytics;
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [react(), stubCoreModules()],
  define: {
    'process.env.NEXT_PUBLIC_API_URL': '""',
  },
  resolve: {
    alias: {
      '@core': path.join(root, 'src'),
    },
  },
  server: { port: 5174 },
  build: { outDir: 'dist', emptyOutDir: true },
});
