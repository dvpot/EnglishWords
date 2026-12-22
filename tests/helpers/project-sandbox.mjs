import { cpSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const sourceRoot = fileURLToPath(new URL('../../', import.meta.url));

export function prepareProjectSandbox(root) {
  mkdirSync(join(root, 'scripts'), { recursive: true });
  mkdirSync(join(root, 'data/content'), { recursive: true });
  const sourceApp = join(sourceRoot, 'app');
  cpSync(sourceApp, join(root, 'app'), {
    recursive: true,
    filter(path) {
      const relativePath = relative(sourceApp, path).split(sep).join('/');
      return relativePath !== 'public/assets' && !relativePath.startsWith('public/assets/');
    },
  });
  cpSync(join(sourceRoot, 'vite.config.js'), join(root, 'vite.config.js'));
  cpSync(join(sourceRoot, 'package.json'), join(root, 'package.json'));
  cpSync(join(sourceRoot, 'scripts/content-validation.mjs'), join(root, 'scripts/content-validation.mjs'));
  writeFileSync(join(root, 'scripts/release-content-validation.mjs'), [
    "import { validateContent } from './content-validation.mjs';",
    'export async function validateContentWithAnimatedWebp(options) {',
    '  return { ...await validateContent(options), approvedAnimatedWebpCount: 0 };',
    '}',
    '',
  ].join('\n'));
  cpSync(join(sourceRoot, 'scripts/cmudict-ipa.mjs'), join(root, 'scripts/cmudict-ipa.mjs'));
  cpSync(join(sourceRoot, 'scripts/cmudict-evidence.mjs'), join(root, 'scripts/cmudict-evidence.mjs'));
  cpSync(join(sourceRoot, 'scripts/ipa-normalization.mjs'), join(root, 'scripts/ipa-normalization.mjs'));
  cpSync(join(sourceRoot, 'scripts/webp-decoder.mjs'), join(root, 'scripts/webp-decoder.mjs'));
  cpSync(join(sourceRoot, 'data/content/starter-v1.schema.json'), join(root, 'data/content/starter-v1.schema.json'));
  cpSync(join(sourceRoot, 'data/content/assets-v1.schema.json'), join(root, 'data/content/assets-v1.schema.json'));
  cpSync(join(sourceRoot, 'data/content/pronunciation-evidence-v2.schema.json'), join(root, 'data/content/pronunciation-evidence-v2.schema.json'));
  cpSync(join(sourceRoot, 'data/content/animations-v1.schema.json'), join(root, 'data/content/animations-v1.schema.json'));
  cpSync(join(sourceRoot, 'data/content/cmudict-ipa-candidate-v1.json'), join(root, 'data/content/cmudict-ipa-candidate-v1.json'));
  cpSync(join(sourceRoot, 'data/content/cmudict-ipa-acceptance-v1.json'), join(root, 'data/content/cmudict-ipa-acceptance-v1.json'));
  cpSync(join(sourceRoot, 'data/content/CMUDICT-LICENSE.txt'), join(root, 'data/content/CMUDICT-LICENSE.txt'));
  symlinkSync(join(sourceRoot, 'node_modules'), join(root, 'node_modules'), 'dir');
}

export function writeSandboxContent(root, fixture) {
  const directory = join(root, 'data/content');
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'starter-v1.json'), `${JSON.stringify(fixture.catalog, null, 2)}\n`);
  writeFileSync(join(directory, 'assets-v1.json'), `${JSON.stringify(fixture.manifest, null, 2)}\n`);
  writeFileSync(join(directory, 'pronunciation-evidence-v2.json'), `${JSON.stringify(fixture.pronunciationEvidence, null, 2)}\n`);
}
