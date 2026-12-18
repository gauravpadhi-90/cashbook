import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const page = (p) => fileURLToPath(new URL(p, import.meta.url));

// The Google script, its settings and the safety rules go on the website with the app, so the script
// can update itself and the rules from there (P&L › Setup). They hold placeholders, no emails.
function scriptFiles() {
  return {
    name: 'script-files',
    generateBundle() {
      for (const f of ['drive-script/Code.gs', 'drive-script/appsscript.json', 'firestore.rules']) {
        this.emitFile({ type: 'asset', fileName: f, source: readFileSync(page('./' + f), 'utf8') });
      }
    },
  };
}

export default defineConfig({
  base: '/cashbook/',
  plugins: [preact(), scriptFiles()],
  build: {
    target: ['safari14', 'chrome80'],
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: page('./index.html'),
        salary: page('./salary/index.html'),
        card: page('./salary/card/index.html'),
        sup: page('./salary/sup/index.html'),
        pnl: page('./pnl/index.html'),
        production: page('./production/index.html'),
        desk: page('./desk/index.html'),
      },
    },
  },
});
