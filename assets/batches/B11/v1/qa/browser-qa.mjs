import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { inspectWebp } from '../../../../../scripts/content-validation.mjs';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const ids = ['ew-0117', 'ew-0118', 'ew-0119', 'ew-0120'];
const labels = {
  'ew-0117': 'fast · быстрый',
  'ew-0118': 'slow · медленный',
  'ew-0119': 'full · полный',
  'ew-0120': 'empty · пустой',
};
const preparation = JSON.parse(readFileSync(resolve(qaDir, 'preparation-results.json'), 'utf8'));
const candidates = preparation.candidates;
assert.deepEqual(candidates.map(({ id }) => id), ids, 'B11 must contain exactly the four planned IDs in order');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function pngInfo(bytes, label) {
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', `${label}: PNG signature`);
  assert.equal(bytes.toString('ascii', 12, 16), 'IHDR', `${label}: PNG IHDR`);
  const chunks = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    assert.ok(offset + 12 + length <= bytes.length, `${label}: complete ${type} chunk`);
    chunks.push(type);
    offset += 12 + length;
    if (type === 'IEND') break;
  }
  assert.equal(offset, bytes.length, `${label}: no trailing bytes`);
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    colorType: bytes[25],
    chunks,
    metadata: chunks.filter((chunk) => ['iCCP', 'eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(chunk)),
  };
}

function webpChunks(bytes, label) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', `${label}: RIFF`);
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', `${label}: WEBP`);
  const chunks = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const kind = bytes.toString('ascii', offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    assert.ok(offset + 8 + length <= bytes.length, `${label}: complete ${kind} chunk`);
    chunks.push(kind);
    offset += 8 + length + (length % 2);
  }
  assert.equal(offset, bytes.length, `${label}: RIFF length`);
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, `${label}: RIFF declared size`);
  return chunks;
}

const integrity = candidates.map((candidate) => {
  const source = readFileSync(resolve(rootDir, candidate.source.path));
  const master = readFileSync(resolve(rootDir, candidate.master.path));
  const webp = readFileSync(resolve(rootDir, candidate.webp.output));
  const sourceInfo = pngInfo(source, `${candidate.id} source`);
  const masterInfo = pngInfo(master, `${candidate.id} master`);
  const webpInfo = inspectWebp(webp);
  const chunks = webpChunks(webp, `${candidate.id} review WebP`);
  assert.deepEqual(sourceInfo.metadata, [], `${candidate.id}: source metadata-free`);
  assert.deepEqual(masterInfo.metadata, [], `${candidate.id}: master metadata-free`);
  assert.equal(sourceInfo.width, sourceInfo.height, `${candidate.id}: square source`);
  assert.equal(sourceInfo.colorType, 2, `${candidate.id}: RGB source`);
  assert.equal(masterInfo.width, 1024, `${candidate.id}: master width`);
  assert.equal(masterInfo.height, 1024, `${candidate.id}: master height`);
  assert.equal(masterInfo.colorType, 2, `${candidate.id}: RGB master`);
  assert.deepEqual(masterInfo.metadata, [], `${candidate.id}: metadata-free master`);
  assert.equal(webpInfo.width, 512, `${candidate.id}: review WebP width`);
  assert.equal(webpInfo.height, 512, `${candidate.id}: review WebP height`);
  assert.ok(webp.length <= 100 * 1024, `${candidate.id}: under the 100 KiB hard limit`);
  assert.ok(!chunks.some((chunk) => ['ANIM', 'ANMF', 'ALPH', 'ICCP', 'EXIF', 'XMP '].includes(chunk)), `${candidate.id}: static opaque metadata-free WebP`);
  assert.equal(sha256(source), candidate.source.sha256, `${candidate.id}: source SHA`);
  assert.equal(sha256(master), candidate.master.sha256, `${candidate.id}: master SHA`);
  assert.equal(sha256(webp), candidate.webp.sha256, `${candidate.id}: WebP SHA`);
  return {
    id: candidate.id,
    source: { path: candidate.source.path, bytes: source.length, sha256: sha256(source), width: sourceInfo.width, height: sourceInfo.height, metadataFree: true },
    master: { path: candidate.master.path, bytes: master.length, sha256: sha256(master), width: 1024, height: 1024, colorType: 'RGB', metadataFree: true },
    webp: { path: candidate.webp.output, bytes: webp.length, kib: Number((webp.length / 1024).toFixed(2)), sha256: sha256(webp), width: 512, height: 512, staticOpaque: true, metadataFree: true, under100KiB: true },
    background: {
      masterMaxDelta: candidate.background.maxChannelDeltaFromTarget,
      webpMaxDelta: candidate.webpBackground.maxChannelDeltaFromTarget,
      within3Rgb: candidate.background.withinTargetTolerance && candidate.webpBackground.withinTargetTolerance,
    },
  };
});
const allHashes = integrity.flatMap(({ source, master, webp }) => [source.sha256, master.sha256, webp.sha256]);
assert.equal(new Set(allHashes).size, allHashes.length, 'all source/master/review WebP SHA-256 values are unique');

mkdirSync(qaDir, { recursive: true });
const browser = await chromium.launch({ headless: true, args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
const browserVersion = browser.version();
const viewportResults = [];
const dprResults = [];
const screenshots = [];
try {
  for (const size of [160, 200, 240, 512]) {
    const width = size === 512 ? 576 : 390;
    const figures = candidates.map((candidate) => (
      `<figure><figcaption>${labels[candidate.id]}</figcaption><img data-id="${candidate.id}" src="${relative(qaDir, resolve(rootDir, candidate.webp.output)).split(sep).join('/')}" width="${size}" height="${size}" alt="${labels[candidate.id]}"></figure>`
    ));
    const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B11 ${size}px QA</title><style>*{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:${width}px;padding:12px}figure{margin:0 0 14px;padding:8px;background:#fff;border:1px solid #d8dde3;border-radius:8px;width:max-content}figcaption{margin:0 0 6px;font-weight:600}img{display:block;width:${size}px;height:${size}px;object-fit:contain;background:#F7F8FA}</style></head><body><main><h1>B11 · ${size} CSS px</h1>${figures.join('')}</main></body></html>`;
    const htmlPath = resolve(qaDir, `gallery-${size}.html`);
    writeFileSync(htmlPath, html);
    const page = await browser.newPage({ viewport: { width, height: 920 }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.dataset.id,
      complete: image.complete,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      cssWidth: image.getBoundingClientRect().width,
      cssHeight: image.getBoundingClientRect().height,
    })));
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    assert.equal(samples.length, 4, `${size}px: four images`);
    assert.ok(samples.every((sample) => sample.complete && sample.naturalWidth === 512 && sample.naturalHeight === 512 && sample.cssWidth === size && sample.cssHeight === size), `${size}px: decode and rendered size`);
    assert.ok(dimensions.scrollWidth <= dimensions.viewportWidth, `${size}px: no horizontal overflow`);
    viewportResults.push({ cssSize: size, dpr: 1, candidateCount: samples.length, horizontalOverflow: false, samples });
    await page.close();
  }

  for (const dpr of [2, 3, 4]) {
    const htmlPath = resolve(qaDir, 'gallery-240.html');
    const page = await browser.newPage({ viewport: { width: 390, height: 920 }, deviceScaleFactor: dpr });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.dataset.id, complete: image.complete, naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight, cssWidth: image.getBoundingClientRect().width,
    })));
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio }));
    assert.equal(dimensions.devicePixelRatio, dpr, `DPR ${dpr}: browser scale`);
    assert.equal(samples.length, 4, `DPR ${dpr}: four images`);
    assert.ok(samples.every((sample) => sample.complete && sample.naturalWidth === 512 && sample.naturalHeight === 512 && sample.cssWidth === 240), `DPR ${dpr}: decode and CSS size`);
    assert.ok(dimensions.scrollWidth <= dimensions.viewportWidth, `DPR ${dpr}: no horizontal overflow`);
    dprResults.push({ cssSize: 240, dpr, physicalDisplaySizePx: 240 * dpr, sourceSizePx: 512, candidateCount: 4, horizontalOverflow: false });
    await page.close();
  }

  for (const [name, pair] of [
    ['fast-slow', ['ew-0117', 'ew-0118']],
    ['full-empty', ['ew-0119', 'ew-0120']],
  ]) {
    const pairCandidates = pair.map((id) => candidates.find((candidate) => candidate.id === id));
    const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B11 ${name} · 160px</title><style>*{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:390px;padding:10px}.pair{display:grid;grid-template-columns:160px 160px;gap:8px}figure{margin:0;padding:7px;background:#fff;border:1px solid #d8dde3;border-radius:8px;width:176px}figcaption{margin:0 0 5px;font-weight:600}img{display:block;width:160px;height:160px;object-fit:contain;background:#F7F8FA}</style></head><body><main><h1>${name} · 160 CSS px</h1><div class="pair">${pairCandidates.map((candidate) => `<figure><figcaption>${labels[candidate.id]}</figcaption><img data-id="${candidate.id}" src="${relative(qaDir, resolve(rootDir, candidate.webp.output)).split(sep).join('/')}" width="160" height="160" alt="${labels[candidate.id]}"></figure>`).join('')}</div></main></body></html>`;
    const htmlPath = resolve(qaDir, `pair-${name}-160.html`);
    writeFileSync(htmlPath, html);
    const page = await browser.newPage({ viewport: { width: 390, height: 260 }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.dataset.id, complete: image.complete, naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight, cssWidth: image.getBoundingClientRect().width,
    })));
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    assert.equal(samples.length, 2, `${name}: pair has two candidates`);
    assert.ok(samples.every((sample) => sample.complete && sample.naturalWidth === 512 && sample.naturalHeight === 512 && sample.cssWidth === 160), `${name}: pair decodes at 160px`);
    assert.ok(dimensions.scrollWidth <= dimensions.viewportWidth, `${name}: pair fits mobile viewport`);
    const screenshotPath = resolve(qaDir, `pair-${name}-160.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true });
    screenshots.push({ path: relative(rootDir, screenshotPath), sha256: sha256(readFileSync(screenshotPath)), ids: pair, cssSize: 160 });
    await page.close();
  }
} finally {
  await browser.close();
}

const report = {
  schemaVersion: 1,
  batchId: 'B11',
  generatedAt: new Date().toISOString(),
  browser: { name: 'Chromium', version: browserVersion, playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version },
  candidateCount: 4,
  integrity,
  viewportResults,
  dprResults,
  pairComparisons: screenshots,
  visualLimitations: ['Размеры проверены в headless Chromium; физические устройства и Telegram WebView не проверялись.'],
};
writeFileSync(resolve(qaDir, 'browser-results.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({
  candidates: integrity.map(({ id, webp }) => ({ id, bytes: webp.bytes, kib: webp.kib, sha256: webp.sha256 })),
  viewportSamples: viewportResults.reduce((sum, item) => sum + item.samples.length, 0),
  dprSamples: dprResults.reduce((sum, item) => sum + item.candidateCount, 0),
  pairScreenshots: screenshots,
}, null, 2));
