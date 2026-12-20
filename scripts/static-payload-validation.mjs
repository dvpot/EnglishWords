import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

function filesUnder(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((item) => {
    const path = join(directory, item.name);
    return item.isDirectory() ? filesUnder(path) : [path];
  }).sort();
}

export function validateStaticPayload(outputDir, manifest, animationManifest = null) {
  const hash = createHash('sha256');
  const allowedAnimations = new Map([
    ['ew-0040', { path: 'assets/animations/ew-0040-clock.svg', sha256: '932e722d3689c5c19fa2256689e7b228ac02f0dd5bc1607a40dfc245dcb2f6e9' }],
    ['ew-0133', { path: 'assets/animations/ew-0133-three.svg', sha256: 'b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77' }],
  ]);
  const animationEntries = animationManifest?.entries ?? [];
  if (animationManifest) {
    assert.deepEqual(animationEntries.map((entry) => entry.candidateId), ['ew-0040', 'ew-0133'], 'animation payload must use the two reviewed IDs in the approved order');
    for (const entry of animationEntries) {
      const approved = allowedAnimations.get(entry.candidateId);
      assert.ok(approved && entry.status === 'approved' && entry.animation.path === approved.path
        && entry.animation.sha256 === approved.sha256, `animation is not on the approved payload allowlist: ${entry.candidateId}`);
    }
  }
  const files = filesUnder(outputDir);
  const relativeFiles = files.map((path) => relative(outputDir, path).split(sep).join('/'));
  assert.ok(relativeFiles.includes('index.html'), 'static output must contain index.html');
  const scriptFile = relativeFiles.find((path) => /^assets\/index-[A-Za-z0-9_-]+\.js$/.test(path));
  const styleFile = relativeFiles.find((path) => /^assets\/index-[A-Za-z0-9_-]+\.css$/.test(path));
  assert.ok(scriptFile, 'static output must include one app bundle');
  assert.ok(styleFile, 'static output must include the app styles');
  const animationFiles = new Map(animationEntries.map((entry) => [entry.animation.path, entry.animation.sha256]));
  const expectedFiles = ['index.html', scriptFile, styleFile, 'licenses/CMUDICT-LICENSE.txt',
    ...manifest.assets.filter((asset) => asset.status === 'approved').map((asset) => asset.path),
    ...animationFiles.keys()];
  assert.deepEqual(relativeFiles, expectedFiles.sort(), 'static output must contain only the app, CMUdict license notice, and approved manifest assets');
  for (const path of relativeFiles) {
    const approvedAnimationSha = animationFiles.get(path);
    assert.ok(path === 'index.html' || /^assets\/index-[A-Za-z0-9_-]+\.(js|css)$/.test(path)
      || path === 'licenses/CMUDICT-LICENSE.txt'
      || /^assets\/vocabulary\/ew-[0-9]{4,}\.webp$/.test(path)
      || approvedAnimationSha, `unexpected static payload file: ${path}`);
    assert.ok(!/\.(jpe?g|png|gif|map)$/i.test(path) && (!/\.svg$/i.test(path) || approvedAnimationSha), `unexpected legacy image or source map in static payload: ${path}`);
    if (approvedAnimationSha) assert.equal(createHash('sha256').update(readFileSync(join(outputDir, path))).digest('hex'), approvedAnimationSha, `animation payload SHA differs from its approved manifest: ${path}`);
    hash.update(path);
    hash.update(readFileSync(join(outputDir, path)));
  }
  const html = readFileSync(join(outputDir, 'index.html'), 'utf8');
  assert.ok(html.includes('./assets/'), 'built HTML must use root-relative Telegram-hosted asset paths');
  assert.doesNotMatch(html, /(?:src|href)=["']\/assets\//, 'built HTML must not reference host-root assets');
  assert.ok(html.includes('id="pronunciationAttribution"'), 'Mini App must expose the pronunciation attribution disclosure');
  assert.ok(html.includes('github.com/cmusphinx/cmudict/tree/74790861f652b15e4ac49015a90074ad62a27690'),
    'attribution must link to the pinned CMUdict revision');
  assert.match(html, /ARPAbet[^<]+IPA/u, 'attribution must explain ARPAbet-to-IPA conversion');
  assert.ok(html.includes('./licenses/CMUDICT-LICENSE.txt'), 'Mini App must link to the complete local CMUdict license');
  assert.doesNotMatch(html, /Wiktionary|Cambridge|pronunciation-evidence-v1|cmudict-ipa-candidate-v1|002-cmudict-ipa-comparison/u,
    'Mini App attribution must not expose historical sources or pre-acceptance comparison data');
  const cmudictLicense = readFileSync(join(outputDir, 'licenses/CMUDICT-LICENSE.txt'), 'utf8');
  assert.ok(cmudictLicense.includes('Copyright (C) 1993-2015 Carnegie Mellon University'), 'static payload must include the full original CMUdict license');
  assert.ok(!relativeFiles.some((path) => path.includes('images/')), 'legacy image paths must not enter static output');
  const bundle = readFileSync(join(outputDir, scriptFile), 'utf8');
  assert.doesNotMatch(bundle, /https?:\/\/[^\s"'`]*github\.com/i, 'runtime bundle must not depend on GitHub');
  assert.doesNotMatch(bundle, /en\.wiktionary\.org|dictionary\.cambridge\.org|pronunciation-evidence-v[12]|oldid=/i,
    'full source evidence must remain outside the client bundle');
  assert.doesNotMatch(bundle, /cmudict-ipa-candidate-v1|cmudict-en-us-ipa-v1/i,
    'independent CMUdict candidate must remain outside the active catalog bundle');
  return { files: relativeFiles, digest: hash.digest('hex') };
}
