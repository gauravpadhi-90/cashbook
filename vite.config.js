import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { fileURLToPath } from 'node:url';

const page = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  base: '/cashbook/',
  plugins: [preact()],
  build: {
    target: ['safari14', 'chrome80'],
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: page('./index.html'),
        salary: page('./salary/index.html'),
        card: page('./salary/card/index.html'),
        pnl: page('./pnl/index.html'),
        production: page('./production/index.html'),
      },
    },
  },
});
