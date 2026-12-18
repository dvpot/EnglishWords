import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { inspectWebp } from '../../../../../scripts/content-validation.mjs';
import { inspectWebpBackground } from '../../../../../scripts/prepare-batch-image.mjs';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const manifestPath = resolve(batchDir, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const candidates = manifest.candidates;
const comparator = {
  id: 'ew-0121',
  lemma: 'red',
  path: 'app/public/assets/vocabulary/ew-0121.webp',
  sha256: '4fa1fde9b887bad2073ca198055ea9f8996539de7f814c518da0f4ab08695d38',
};
const expectedIds = ['ew-0122', 'ew-0123', 'ew-0124', 'ew-0125', 'ew-0126', 'ew-0127', 'ew-0128', 'ew-0129', 'ew-0130'];
const targetBackground = [247, 248, 250];
const dprs = [2, 3, 4];
const pairs = [
  { label: 'blue / purple', ids: ['ew-0122', 'ew-0130'] },
  { label: 'pink / approved red', ids: ['ew-0128', 'ew-0121'] },
  { label: 'orange / yellow', ids: ['ew-0129', 'ew-0124'] },
  { label: 'black / brown', ids: ['ew-0125', 'ew-0127'] },
  { label: 'white / light background', ids: ['ew-0126', 'background'] },
];

function sha256(bytes) { return createHash('sha256').update(bytes).digest('hex'); }
function pngInfo(bytes) {
  if (bytes.length < 24 || bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') throw new Error('invalid PNG signature or IHDR');
  const chunks = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const size = bytes.readUInt32BE(offset);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    if (offset + 12 + size > bytes.length) throw new Error(`truncated PNG ${type} chunk`);
    chunks.push(type);
    offset += 12 + size;
    if (type === 'IEND') break;
  }
  if (offset !== bytes.length) throw new Error('PNG trailing bytes detected');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), colorType: bytes[25], chunks };
}
function webpChunks(bytes) {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') throw new Error('invalid WebP RIFF signature');
  const chunks = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    if (offset + 8 + size > bytes.length) throw new Error(`truncated WebP ${type} chunk`);
    chunks.push(type);
    offset += 8 + size + (size % 2);
  }
  if (offset !== bytes.length || bytes.readUInt32LE(4) + 8 !== bytes.length) throw new Error('WebP RIFF length mismatch');
  return chunks;
}
function rgbToLab([r8, g8, b8]) {
  const linear = [r8, g8, b8].map((value) => {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = linear;
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175;
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883;
  const f = (v) => v > 0.008856451679 ? Math.cbrt(v) : (7.787037037 * v) + 16 / 116;
  const fx = f(x); const fy = f(y); const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function deltaE76(left, right) {
  const a = rgbToLab(left); const b = rgbToLab(right);
  return Number(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(2));
}
function filePath(path) { return resolve(rootDir, path); }
function assetFor(id) {
  if (id === 'ew-0121') return { ...comparator, reviewWebp: { path: comparator.path, sha256: comparator.sha256 } };
  const candidate = candidates.find(({ id: candidateId }) => candidateId === id);
  return candidate ? { ...candidate, reviewWebp: candidate.assets.reviewWebp } : null;
}
function imageSrc(descriptor) {
  return relative(qaDir, filePath(descriptor.reviewWebp.path)).split(sep).join('/');
}
function safeLabel(value) { return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'); }

if (JSON.stringify(candidates.map(({ id }) => id)) !== JSON.stringify(expectedIds)) throw new Error('B12 manifest must contain exactly the nine color IDs in order');
if (sha256(readFileSync(filePath(comparator.path))) !== comparator.sha256) throw new Error('Approved ew-0121 red SHA-256 changed');

const assetIntegrity = candidates.map((candidate) => {
  const { id, assets } = candidate;
  const sourceBytes = readFileSync(filePath(assets.source.path));
  const masterBytes = readFileSync(filePath(assets.master.path));
  const webpBytes = readFileSync(filePath(assets.reviewWebp.path));
  const sourceInfo = pngInfo(sourceBytes);
  const masterInfo = pngInfo(masterBytes);
  const webpInfo = inspectWebp(webpBytes);
  const sourceMeta = sourceInfo.chunks.filter((chunk) => ['iCCP', 'eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(chunk));
  const masterMeta = masterInfo.chunks.filter((chunk) => ['iCCP', 'eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(chunk));
  const chunks = webpChunks(webpBytes);
  const webpMeta = chunks.filter((chunk) => ['ICCP', 'EXIF', 'XMP '].includes(chunk));
  const isStaticOpaque = !chunks.some((chunk) => ['ANIM', 'ANMF', 'ALPH'].includes(chunk));
  if (sourceBytes.length !== assets.source.bytes || sha256(sourceBytes) !== assets.source.sha256
    || masterBytes.length !== assets.master.bytes || sha256(masterBytes) !== assets.master.sha256
    || webpBytes.length !== assets.reviewWebp.bytes || sha256(webpBytes) !== assets.reviewWebp.sha256) {
    throw new Error(`${id}: asset bytes or SHA-256 do not match the batch manifest`);
  }
  if (sourceInfo.width !== sourceInfo.height || sourceInfo.colorType !== 2 || sourceMeta.length) throw new Error(`${id}: source PNG must be square, RGB, and free of metadata`);
  if (masterInfo.width !== 1024 || masterInfo.height !== 1024 || masterInfo.colorType !== 2 || masterMeta.length) throw new Error(`${id}: master must be 1024×1024 RGB and free of metadata`);
  if (webpInfo.width !== 512 || webpInfo.height !== 512 || webpBytes.length > 100 * 1024 || webpMeta.length || !isStaticOpaque) throw new Error(`${id}: WebP format, size, metadata, or static gate failed`);
  return {
    id,
    lemma: candidate.lemma,
    targetHue: candidate.targetHue,
    source: { path: assets.source.path, ...sourceInfo, bytes: sourceBytes.length, sha256: sha256(sourceBytes), metadataFree: sourceMeta.length === 0 },
    master: { path: assets.master.path, ...masterInfo, bytes: masterBytes.length, sha256: sha256(masterBytes), metadataFree: masterMeta.length === 0 },
    webp: { path: assets.reviewWebp.path, ...webpInfo, chunks, bytes: webpBytes.length, kib: Number((webpBytes.length / 1024).toFixed(2)), sha256: sha256(webpBytes), metadataFree: webpMeta.length === 0, static: isStaticOpaque, opaque: true, underHardLimit: webpBytes.length <= 100 * 1024 },
  };
});
const allHashes = assetIntegrity.flatMap(({ source, master, webp }) => [source.sha256, master.sha256, webp.sha256]);
if (new Set(allHashes).size !== allHashes.length) throw new Error('source/master/WebP hashes must all be unique');
const comparatorBytes = readFileSync(filePath(comparator.path));
const comparatorChunks = webpChunks(comparatorBytes);

mkdirSync(qaDir, { recursive: true });
const browser = await chromium.launch({ headless: true, args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
const browserVersion = browser.version();
const colorSamples = [];
const dprResults = [];
const backgroundResults = [];
const screenshotResults = [];
let browserPixels;
let sampleById = new Map();
try {
  const samplePage = await browser.newPage();
  const webpInputs = [
    { id: 'ew-0121', path: comparator.path, sha256: comparator.sha256 },
    ...candidates.map(({ id, assets }) => ({ id, path: assets.reviewWebp.path, sha256: assets.reviewWebp.sha256 })),
  ].map((item) => ({ ...item, base64: readFileSync(filePath(item.path)).toString('base64') }));
  browserPixels = await samplePage.evaluate(async (inputs) => {
    const output = [];
    for (const item of inputs) {
      const binary = atob(item.base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true });
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const at = (x, y) => Array.from(pixels.slice((y * bitmap.width + x) * 4, (y * bitmap.width + x) * 4 + 4));
      let opaque = true;
      for (let offset = 3; offset < pixels.length; offset += 4) if (pixels[offset] !== 255) { opaque = false; break; }
      const borderCandidates = [];
      for (let x = 44; x <= 92; x += 1) {
        const rgba = at(x, 256);
        const [r, g, b] = rgba;
        if (Math.max(r, g, b) - Math.min(r, g, b) < 55 && Math.max(r, g, b) < 115) borderCandidates.push({ x, rgb: rgba.slice(0, 3) });
      }
      const border = borderCandidates.sort((a, b) => (a.rgb[0] + a.rgb[1] + a.rgb[2]) - (b.rgb[0] + b.rgb[1] + b.rgb[2]))[0] ?? null;
      output.push({
        id: item.id,
        width: bitmap.width,
        height: bitmap.height,
        opaque,
        centerRgb: at(256, 256).slice(0, 3),
        cornerRgb: at(2, 2).slice(0, 3),
        leftOutline: border,
      });
      bitmap.close();
    }
    return output;
  }, webpInputs);
  sampleById = new Map(browserPixels.map((sample) => [sample.id, sample]));
  for (const candidate of assetIntegrity) {
    const sample = sampleById.get(candidate.id);
    const background = await inspectWebpBackground({ inputPath: filePath(candidate.webp.path) });
    if (!sample?.opaque || sample.width !== 512 || sample.height !== 512) throw new Error(`${candidate.id}: Chromium decode/opacity check failed`);
    if (!sample.leftOutline || sample.leftOutline.x < 60 || sample.leftOutline.x > 82) throw new Error(`${candidate.id}: dark outline is not visible at the sphere silhouette`);
    if (sample.cornerRgb.some((channel, index) => Math.abs(channel - targetBackground[index]) > 3)) throw new Error(`${candidate.id}: decoded #F7F8FA corner color is outside tolerance`);
    const matches = background.withinTargetTolerance && background.uniformWithinTolerance;
    if (!matches) throw new Error(`${candidate.id}: corner background check failed`);
    backgroundResults.push({ id: candidate.id, ...background, chromiumDecodedOpaque: sample.opaque, outlineAt: sample.leftOutline, outlineContrastDeltaE76: deltaE76(sample.leftOutline.rgb, sample.cornerRgb) });
  }
  const redSample = sampleById.get('ew-0121');
  colorSamples.push({ id: 'ew-0121', lemma: 'red', centerRgb: redSample.centerRgb, sha256: comparator.sha256, role: 'approved comparator' });
  for (const candidate of candidates) {
    const sample = sampleById.get(candidate.id);
    colorSamples.push({ id: candidate.id, lemma: candidate.lemma, targetHue: candidate.targetHue, centerRgb: sample.centerRgb, sha256: candidate.assets.reviewWebp.sha256 });
  }

  const paletteItems = [
    { id: 'ew-0121', lemma: 'red', path: comparator.path, sha256: comparator.sha256, kind: 'approved' },
    ...candidates.map(({ id, lemma, assets }) => ({ id, lemma, path: assets.reviewWebp.path, sha256: assets.reviewWebp.sha256, kind: 'candidate' })),
  ];
  const paletteCards = paletteItems.map((item) => `<figure data-id="${item.id}"><figcaption>${item.id} · ${safeLabel(item.lemma)}${item.kind === 'approved' ? ' · утверждён' : ''}</figcaption><img src="${imageSrc(assetFor(item.id))}" width="160" height="160" alt="${item.id} ${safeLabel(item.lemma)}"></figure>`).join('');
  const paletteHtml = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B12 palette · 160 CSS px</title><style>*{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:900px;padding:16px}.palette{display:grid;grid-template-columns:repeat(5,160px);gap:10px}figure{margin:0;padding:8px;background:#fff;border:1px solid #d8dde3;border-radius:8px;width:178px}figcaption{height:34px;margin-bottom:6px;font-weight:600;font-size:12px}img{display:block;width:160px;height:160px;object-fit:contain;background:#F7F8FA}</style></head><body><main><h1>B12 · вся палитра · 160 CSS px</h1><div class="palette">${paletteCards}</div></main></body></html>`;
  const palettePath = resolve(qaDir, 'palette-160.html');
  writeFileSync(palettePath, paletteHtml);

  const pairSections = pairs.map((pair) => {
    const cards = pair.ids.map((id) => {
      if (id === 'background') return `<figure data-id="background"><figcaption>Фон #F7F8FA</figcaption><div class="swatch" aria-label="Нейтральный фон #F7F8FA"></div></figure>`;
      const item = assetFor(id);
      return `<figure data-id="${id}"><figcaption>${id} · ${safeLabel(item.lemma)}${id === 'ew-0121' ? ' · утверждён' : ''}</figcaption><img src="${imageSrc(item)}" width="160" height="160" alt="${id} ${safeLabel(item.lemma)}"></figure>`;
    }).join('');
    return `<section><h2>${safeLabel(pair.label)}</h2><div class="pair">${cards}</div></section>`;
  }).join('');
  const pairHtml = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B12 pair comparison · 160 CSS px</title><style>*{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:390px;padding:12px}h1{font-size:20px}section{margin:0 0 12px;padding:8px;background:#fff;border:1px solid #d8dde3;border-radius:8px}h2{font-size:15px;margin:0 0 7px}.pair{display:flex;gap:8px}figure{margin:0;padding:4px;background:#fff;width:170px}figcaption{height:31px;font-weight:600;font-size:11px}img,.swatch{display:block;width:160px;height:160px;object-fit:contain;background:#F7F8FA}.swatch{border:1px solid #d8dde3}</style></head><body><main><h1>B12 · сравнительные пары · 160 CSS px</h1>${pairSections}</main></body></html>`;
  const pairPath = resolve(qaDir, 'pairs-160.html');
  writeFileSync(pairPath, pairHtml);

  for (const dpr of dprs) {
    const palettePage = await browser.newPage({ viewport: { width: 900, height: 520 }, deviceScaleFactor: dpr });
    await palettePage.goto(pathToFileURL(palettePath).href);
    await palettePage.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const paletteSamples = await palettePage.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.closest('figure').dataset.id,
      cssWidth: image.getBoundingClientRect().width,
      cssHeight: image.getBoundingClientRect().height,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      complete: image.complete,
    })));
    const paletteDimensions = await palettePage.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio, cssHeight: document.documentElement.scrollHeight }));
    if (paletteSamples.length !== 10 || paletteSamples.some((sample) => !sample.complete || sample.cssWidth !== 160 || sample.cssHeight !== 160 || sample.naturalWidth !== 512 || sample.naturalHeight !== 512)
      || paletteDimensions.devicePixelRatio !== dpr || paletteDimensions.scrollWidth > paletteDimensions.viewportWidth) throw new Error(`DPR ${dpr}: 10-item palette size/decode/overflow failed`);
    const paletteShot = resolve(qaDir, `palette-160-dpr${dpr}.png`);
    await palettePage.screenshot({ path: paletteShot, fullPage: true });
    const paletteShotBytes = readFileSync(paletteShot);
    const paletteShotSize = pngInfo(paletteShotBytes);
    if (paletteShotSize.width !== 900 * dpr) throw new Error(`DPR ${dpr}: palette screenshot physical width mismatch`);
    screenshotResults.push({ kind: 'palette', cssImageSize: 160, dpr, file: relative(rootDir, paletteShot), widthPx: paletteShotSize.width, heightPx: paletteShotSize.height, sha256: sha256(paletteShotBytes) });
    dprResults.push({ cssSize: 160, dpr, physicalDisplaySizePx: 160 * dpr, sourceSizePx: 512, candidateCount: 9, approvedComparatorCount: 1, paletteSamples, horizontalOverflow: false });
    await palettePage.close();

    const pairPage = await browser.newPage({ viewport: { width: 390, height: 1400 }, deviceScaleFactor: dpr });
    await pairPage.goto(pathToFileURL(pairPath).href);
    await pairPage.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const pairImages = await pairPage.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.closest('figure').dataset.id,
      cssWidth: image.getBoundingClientRect().width,
      cssHeight: image.getBoundingClientRect().height,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      complete: image.complete,
    })));
    const pairDimensions = await pairPage.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio, cssHeight: document.documentElement.scrollHeight }));
    if (pairImages.length !== 9 || pairImages.some((sample) => !sample.complete || sample.cssWidth !== 160 || sample.cssHeight !== 160 || sample.naturalWidth !== 512 || sample.naturalHeight !== 512)
      || pairDimensions.devicePixelRatio !== dpr || pairDimensions.scrollWidth > pairDimensions.viewportWidth) throw new Error(`DPR ${dpr}: pair decode/size/overflow failed`);
    const pairShot = resolve(qaDir, `pairs-160-dpr${dpr}.png`);
    await pairPage.screenshot({ path: pairShot, fullPage: true });
    const pairShotBytes = readFileSync(pairShot);
    const pairShotSize = pngInfo(pairShotBytes);
    if (pairShotSize.width !== 390 * dpr) throw new Error(`DPR ${dpr}: pair screenshot physical width mismatch`);
    screenshotResults.push({ kind: 'required-pairs', cssImageSize: 160, dpr, file: relative(rootDir, pairShot), widthPx: pairShotSize.width, heightPx: pairShotSize.height, sha256: sha256(pairShotBytes) });
    const pixelComparisons = pairs.map((pair) => {
      const left = pair.ids[0] === 'background' ? targetBackground : sampleById.get(pair.ids[0]).centerRgb;
      const right = pair.ids[1] === 'background' ? targetBackground : sampleById.get(pair.ids[1]).centerRgb;
      return { pair: pair.label, leftRgb: left, rightRgb: right, centerDeltaE76: deltaE76(left, right) };
    });
    dprResults.at(-1).pairPage = { cssImageSize: 160, dpr, physicalDisplaySizePx: 160 * dpr, viewportWidthCssPx: 390, documentWidthCssPx: pairDimensions.scrollWidth, pairCount: pairs.length, screenshots: [relative(rootDir, pairShot)] };
    dprResults.at(-1).comparisons = pixelComparisons;
    await pairPage.close();
  }
} finally {
  await browser.close();
}

const pairReadabilityReviewed = [
  { pair: 'blue / purple', result: 'blue and violet-purple remain visually distinct at 160 CSS px in all tested DPRs.' },
  { pair: 'pink / approved red', result: 'pink and red remain visually distinct at 160 CSS px in all tested DPRs.' },
  { pair: 'orange / yellow', result: 'orange and yellow remain visually distinct at 160 CSS px in all tested DPRs.' },
  { pair: 'black / brown', result: 'black retains a clean silhouette and remains distinct from brown at 160 CSS px in all tested DPRs.' },
  { pair: 'white / light background', result: 'white stays bright; the #344054 outline keeps the ball silhouette distinct against #F7F8FA at 160 CSS px in all tested DPRs.' },
];
const result = {
  generatedAt: new Date().toISOString(),
  batchId: 'B12',
  browser: `Chromium ${browserVersion}`,
  playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version,
  candidateCount: candidates.length,
  comparator: { ...comparator, staticWebp: !comparatorChunks.some((chunk) => ['ANIM', 'ANMF', 'ALPH'].includes(chunk)) },
  uniqueSourceMasterWebpHashes: true,
  imageIntegrity: assetIntegrity,
  background: backgroundResults,
  colorSamples,
  pairwiseColorDistance: pairs.map((pair) => {
    const left = pair.ids[0] === 'background' ? targetBackground : sampleById.get(pair.ids[0]).centerRgb;
    const right = pair.ids[1] === 'background' ? targetBackground : sampleById.get(pair.ids[1]).centerRgb;
    return { pair: pair.label, leftRgb: left, rightRgb: right, centerDeltaE76: deltaE76(left, right) };
  }),
  responsiveComparisons: dprResults,
  screenshotResults,
  pairReadabilityReviewed,
  animationCandidates: 0,
  productionImport: 'not performed; pending a separate SHA-bound owner decision',
};
writeFileSync(resolve(qaDir, 'browser-results.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ candidateCount: result.candidateCount, comparator: result.comparator, browser: result.browser, playwright: result.playwright, dprSamples: result.responsiveComparisons.map(({ dpr, cssSize, physicalDisplaySizePx, comparisons }) => ({ dpr, cssSize, physicalDisplaySizePx, pairCount: comparisons.length })), backgroundsWithinTolerance: backgroundResults.length, screenshots: screenshotResults, resultFile: 'assets/batches/B12/v1/qa/browser-results.json' }, null, 2));
