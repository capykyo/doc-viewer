import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';
import { docApiPlugin } from './src/plugins/doc-api-plugin';
import { resolveDocRoot } from './src/config/resolve-root';

const docRoot = resolveDocRoot();

export default defineConfig({
  plugins: [react(), docApiPlugin(docRoot)],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5174,
  },
});
