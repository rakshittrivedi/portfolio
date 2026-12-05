import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function copyContentPlugin(): Plugin {
  return {
    name: 'copy-content-dir',
    closeBundle() {
      const srcDir = path.resolve(process.cwd(), 'content');
      const outDir = path.resolve(process.cwd(), 'dist/content');
      if (existsSync(srcDir)) {
        cpSync(srcDir, outDir, { recursive: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [copyContentPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
