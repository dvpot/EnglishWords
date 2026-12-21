import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { formatValidationErrors, validateContent } from './scripts/content-validation.mjs';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const appRoot = fileURLToPath(new URL('./app', import.meta.url));
const releaseOutputDir = fileURLToPath(new URL('./.release-staging', import.meta.url));
const draftOutputDir = fileURLToPath(new URL('./dist-draft', import.meta.url));
const configuredReleaseOutput = process.env.ENGLISHWORDS_RELEASE_STAGING_DIR
  ? resolve(process.env.ENGLISHWORDS_RELEASE_STAGING_DIR)
  : releaseOutputDir;
const contentDir = resolve(rootDir, 'data/content');
const animationManifestPath = resolve(contentDir, 'animations-v1.json');

function readContent(fileName) {
  return JSON.parse(readFileSync(resolve(contentDir, fileName), 'utf8'));
}

function readOptionalContent(fileName) {
  const path = resolve(contentDir, fileName);
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

function contentReleaseGate(mode) {
  return {
    name: 'englishwords-content-release-gate',
    apply: 'build',
    async buildStart() {
      if (mode !== 'draft' && configuredReleaseOutput !== releaseOutputDir) {
        throw new Error('Release builds must use the project-owned .release-staging directory.');
      }
      if (mode !== 'draft' && !process.env.ENGLISHWORDS_RELEASE_STAGING_DIR) {
        throw new Error('Use npm run build:release so stale dist output is invalidated and verified.');
      }
      try {
        const result = await validateContent({
          catalog: readContent('starter-v1.json'),
          manifest: readContent('assets-v1.json'),
          animationManifest: readOptionalContent('animations-v1.json'),
          pronunciationEvidence: readContent('pronunciation-evidence-v2.json'),
          rootDir,
          mode: mode === 'draft' ? 'draft' : 'release',
        });
        this.info(`Validated ${result.entryCount} catalog entries, ${result.assetCount} static asset rows and ${result.approvedAnimationCount} approved animations.`);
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
  resolve: {
    alias: [
      { find: '@englishwords/catalog', replacement: resolve(contentDir, 'starter-v1.json') },
      { find: '@englishwords/manifest', replacement: resolve(contentDir, 'assets-v1.json') },
      {
        find: '@englishwords/animations',
        replacement: existsSync(animationManifestPath)
          ? animationManifestPath
          : resolve(appRoot, 'src/empty-animations.js'),
      },
    ],
  },
  server: { fs: { allow: [rootDir] } },
  build: {
    outDir: mode === 'draft' ? draftOutputDir : configuredReleaseOutput,
    assetsDir: 'assets',
    emptyOutDir: true,
    sourcemap: false,
  },
}));
