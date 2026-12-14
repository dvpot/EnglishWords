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

export function validateStaticPayload(outputDir, manifest) {
  const hash = createHash('sha256');
  const files = filesUnder(outputDir);
  const relativeFiles = files.map((path) => relative(outputDir, path).split(sep).join('/'));
  assert.ok(relativeFiles.includes('index.html'), 'static output must contain index.html');
  const scriptFile = relativeFiles.find((path) => /^assets\/index-[A-Za-z0-9_-]+\.js$/.test(path));
  const styleFile = relativeFiles.find((path) => /^assets\/index-[A-Za-z0-9_-]+\.css$/.test(path));
  assert.ok(scriptFile, 'static output must include one app bundle');
  assert.ok(styleFile, 'static output must include the app styles');
  const expectedFiles = ['index.html', scriptFile, styleFile,
    ...manifest.assets.filter((asset) => asset.status === 'approved').map((asset) => asset.path)];
  assert.deepEqual(relativeFiles, expectedFiles.sort(), 'static output must contain only the app and approved manifest assets');
  for (const path of relativeFiles) {
    assert.ok(path === 'index.html' || /^assets\/index-[A-Za-z0-9_-]+\.(js|css)$/.test(path)
      || /^assets\/vocabulary\/ew-[0-9]{4,}\.webp$/.test(path), `unexpected static payload file: ${path}`);
    assert.ok(!/\.(jpe?g|png|gif|svg|map)$/i.test(path), `unexpected legacy image or source map in static payload: ${path}`);
    hash.update(path);
    hash.update(readFileSync(join(outputDir, path)));
  }
  const html = readFileSync(join(outputDir, 'index.html'), 'utf8');
  assert.ok(html.includes('./assets/'), 'built HTML must use root-relative Telegram-hosted asset paths');
  assert.doesNotMatch(html, /(?:src|href)=["']\/assets\//, 'built HTML must not reference host-root assets');
  assert.ok(html.includes('id="pronunciationAttribution"'), 'Mini App must expose the pronunciation attribution disclosure');
  assert.ok(html.includes('data/content/pronunciation-evidence-v1.json'), 'attribution must link to the source evidence registry');
  assert.ok(html.includes('creativecommons.org/licenses/by-sa/4.0/'), 'attribution must link to CC BY-SA 4.0');
  assert.ok(html.includes('gnu.org/licenses/fdl-1.3.html'), 'attribution must link to GFDL');
  assert.ok(!relativeFiles.some((path) => path.includes('images/')), 'legacy image paths must not enter static output');
  const bundle = readFileSync(join(outputDir, scriptFile), 'utf8');
  assert.doesNotMatch(bundle, /https?:\/\/[^\s"'`]*github\.com/i, 'runtime bundle must not depend on GitHub');
  assert.doesNotMatch(bundle, /en\.wiktionary\.org|pronunciation-evidence-v1|oldid=/i,
    'full source evidence must remain outside the client bundle');
  return { files: relativeFiles, digest: hash.digest('hex') };
}
