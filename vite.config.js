import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { formatValidationErrors, validateContent } from './scripts/content-validation.mjs';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const appRoot = fileURLToPath(new URL('./app', import.meta.url));
const releaseOutputDir = fileURLToPath(new URL('./dist', import.meta.url));
const draftOutputDir = fileURLToPath(new URL('./dist-draft', import.meta.url));

function readContent(path) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
}

function contentReleaseGate(mode) {
  return {
    name: 'englishwords-content-release-gate',
    apply: 'build',
    buildStart() {
      try {
        const result = validateContent({
          catalog: readContent('./data/content/starter-v1.json'),
          manifest: readContent('./data/content/assets-v1.json'),
          rootDir,
          mode: mode === 'draft' ? 'draft' : 'release',
        });
        this.info(`Validated ${result.entryCount} catalog entries and ${result.assetCount} asset rows.`);
      } catch (error) {
        if (error.errors) this.error(formatValidationErrors(error.errors));
        throw error;
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  root: appRoot,
  base: './',
  plugins: [contentReleaseGate(mode)],
  server: { fs: { allow: [rootDir] } },
  build: {
    outDir: mode === 'draft' ? draftOutputDir : releaseOutputDir,
    assetsDir: 'assets',
    emptyOutDir: true,
    sourcemap: false,
  },
}));
