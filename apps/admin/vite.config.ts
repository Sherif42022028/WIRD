import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@wird/api-client': path.resolve(__dirname, '../../packages/api-client/src/index.ts'),
      '@wird/shared-types': path.resolve(__dirname, '../../packages/shared-types/src/index.ts'),
      '@wird/design-tokens': path.resolve(__dirname, '../../packages/design-tokens/src/index.ts'),
    },
  },
  server: {
    port: 5173,
  },
});
