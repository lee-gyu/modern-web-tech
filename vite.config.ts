import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tanstackRouter } from '@tanstack/router-plugin/vite';

export default defineConfig({
  plugins: [
    // TanStack Router plugin must run before @vitejs/plugin-react
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
  ],
  build: {
    // Keep cutting-edge CSS syntax (e.g. `@container anchored(...)`) intact without
    // lightningcss rejecting or stripping newly shipped CSS features during minification.
    cssMinify: false,
  },
});
