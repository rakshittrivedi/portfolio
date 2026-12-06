import { cpSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { parseArchData, parseChromeCopy, parseKB } from './src/lib/content.ts';

function validateAllContent(contentDir: string): void {
  const storyPath = path.join(contentDir, 'story.md');
  const story = readFileSync(storyPath, 'utf-8');
  if (story.trim().length === 0) {
    throw new Error('content/story.md must not be empty');
  }

  const kbRaw = JSON.parse(
    readFileSync(path.join(contentDir, 'navigator-kb.json'), 'utf-8'),
  ) as unknown;
  parseKB(kbRaw);

  const chromePath = path.join(contentDir, 'chrome.json');
  if (existsSync(chromePath)) {
    const chromeRaw = JSON.parse(readFileSync(chromePath, 'utf-8')) as unknown;
    parseChromeCopy(chromeRaw);
  }

  const archDir = path.join(contentDir, 'architectures');
  if (existsSync(archDir)) {
    for (const file of readdirSync(archDir)) {
      if (!file.endsWith('.json')) {
        continue;
      }
      const raw = JSON.parse(readFileSync(path.join(archDir, file), 'utf-8')) as unknown;
      parseArchData(raw);
    }
  }
}

function contentPipelinePlugin(): Plugin {
  return {
    name: 'content-pipeline',
    buildStart() {
      const contentDir = path.resolve(process.cwd(), 'content');
      if (existsSync(contentDir)) {
        validateAllContent(contentDir);
      }
    },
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
  plugins: [contentPipelinePlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/gsap')) {
            return 'gsap';
          }
          return undefined;
        },
      },
    },
  },
});
