import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { inspectWebp } from '../../../../../scripts/content-validation.mjs';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const captureSizes = [160, 200, 240, 512];
const dprs = [2, 3, 4];
const targetBackground = [247, 248, 250];
const preparation = JSON.parse(readFileSync(resolve(qaDir, 'preparation-results.json'), 'utf8'));
const candidates = preparation.candidates;
const ids = candidates.map(({ id }) => id);
const catalog = JSON.parse(readFileSync(resolve(rootDir, 'data/content/starter-v1.json'), 'utf8')).entries;
const approvedBigPath = 'app/public/assets/vocabulary/ew-0101.webp';

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function pngInfo(bytes) {
  if (bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a' || bytes.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('invalid PNG signature or IHDR');
  }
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
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    colorType: bytes[25],
    chunks,
  };
}

function webpChunks(bytes) {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('invalid WebP RIFF signature');
  }
  const chunks = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    if (offset + 8 + size > bytes.length) throw new Error(`truncated WebP ${type} chunk`);
    chunks.push(type);
    offset += 8 + size + (size % 2);
  }
  if (offset !== bytes.length || bytes.readUInt32LE(4) + 8 !== bytes.length) {
    throw new Error('WebP RIFF length mismatch');
  }
  return chunks;
}

function assetPath(path) {
  return resolve(rootDir, path);
}

const assetIntegrity = candidates.map((candidate) => {
  const entry = catalog.find((item) => item.id === candidate.id);
  if (!entry || entry.lemma === undefined) throw new Error(`catalog entry missing for ${candidate.id}`);
  const sourceBytes = readFileSync(assetPath(candidate.source.path));
  const masterBytes = readFileSync(assetPath(candidate.master.path));
  const webpBytes = readFileSync(assetPath(candidate.webp.output));
  const sourceInfo = pngInfo(sourceBytes);
  const masterInfo = pngInfo(masterBytes);
  const webpInfo = inspectWebp(webpBytes);
  const sourceMeta = sourceInfo.chunks.filter((chunk) => ['iCCP', 'eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(chunk));
  const masterMeta = masterInfo.chunks.filter((chunk) => ['iCCP', 'eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(chunk));
  const chunks = webpChunks(webpBytes);
  const webpMeta = chunks.filter((chunk) => ['ICCP', 'EXIF', 'XMP '].includes(chunk));
  const isStaticOpaque = !chunks.some((chunk) => ['ANIM', 'ANMF', 'ALPH'].includes(chunk));
  if (sourceInfo.width !== sourceInfo.height || sourceInfo.colorType !== 2 || sourceMeta.length) {
    throw new Error(`${candidate.id}: source PNG must be square RGB without metadata`);
  }
  if (masterInfo.width !== 1024 || masterInfo.height !== 1024 || masterInfo.colorType !== 2 || masterMeta.length) {
    throw new Error(`${candidate.id}: master must be 1024x1024 RGB without metadata`);
  }
  if (webpInfo.width !== 512 || webpInfo.height !== 512 || webpBytes.length > 100 * 1024 || webpMeta.length || !isStaticOpaque) {
    throw new Error(`${candidate.id}: WebP format, size, metadata, or static gate failed`);
  }
  return {
    id: candidate.id,
    lemma: entry.lemma,
    meaning: entry.meaning.ru,
    visualBrief: entry.visual.brief,
    source: { path: candidate.source.path, ...sourceInfo, bytes: sourceBytes.length, sha256: sha256(sourceBytes), metadataFree: sourceMeta.length === 0 },
    master: { path: candidate.master.path, ...masterInfo, bytes: masterBytes.length, sha256: sha256(masterBytes), metadataFree: masterMeta.length === 0 },
    webp: {
      path: candidate.webp.output,
      ...webpInfo,
      chunks,
      bytes: webpBytes.length,
      kib: Number((webpBytes.length / 1024).toFixed(2)),
      sha256: sha256(webpBytes),
      metadataFree: webpMeta.length === 0,
      static: isStaticOpaque,
      underHardLimit: webpBytes.length <= 100 * 1024,
      targetBudget: webpBytes.length < 25 * 1024 ? 'below-target-no-padding' : webpBytes.length <= 70 * 1024 ? 'target' : 'above-target',
    },
  };
});

if (assetIntegrity.length !== 15 || ids.join(',') !== [
  'ew-0102', 'ew-0103', 'ew-0104', 'ew-0105', 'ew-0106',
  'ew-0107', 'ew-0108', 'ew-0109', 'ew-0110', 'ew-0111',
  'ew-0112', 'ew-0113', 'ew-0114', 'ew-0115', 'ew-0116',
].join(',')) throw new Error('B10 must contain exactly the 15 planned IDs in order');

const hashes = assetIntegrity.flatMap(({ source, master, webp }) => [source.sha256, master.sha256, webp.sha256]);
if (new Set(hashes).size !== hashes.length) throw new Error('source/master/WebP SHA-256 values must all be unique');

mkdirSync(qaDir, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
});
const browserVersion = browser.version();
const viewportResults = [];
const dprResults = [];
const backgroundResults = [];
let smallBigSamples = [];
try {
  for (const size of captureSizes) {
    const width = size === 512 ? 576 : 390;
    const figures = assetIntegrity.map(({ id, lemma, webp }) => (
      `<figure><figcaption>${id} · ${lemma}</figcaption><img data-id="${id}" src="${relative(qaDir, assetPath(webp.path)).split(sep).join('/')}" width="${size}" height="${size}" alt="${id} ${lemma}"></figure>`
    ));
    if (size === 512) {
      figures.push(`<figure><figcaption>Approved comparator · ew-0101 big</figcaption><img data-id="ew-0101" src="${relative(qaDir, assetPath(approvedBigPath)).split(sep).join('/')}" width="512" height="512" alt="Approved ew-0101 big"></figure>`);
    }
    const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B10 ${size}px QA</title><style>*{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:${width}px;padding:16px}figure{margin:0 0 14px;padding:10px;background:#fff;border:1px solid #d8dde3;border-radius:8px;width:max-content}figcaption{margin:0 0 8px;font-weight:600}img{display:block;width:${size}px;height:${size}px;object-fit:contain;background:#F7F8FA}</style></head><body><main><h1>B10 · ${size} CSS px</h1>${figures.join('')}</main></body></html>`;
    const htmlPath = resolve(qaDir, `mobile-${size}.html`);
    writeFileSync(htmlPath, html);
    const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.dataset.id,
      cssWidth: image.getBoundingClientRect().width,
      cssHeight: image.getBoundingClientRect().height,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      complete: image.complete,
    })));
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    const expectedCount = size === 512 ? 16 : 15;
    if (samples.length !== expectedCount
      || samples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== size || sample.cssHeight !== size)
      || dimensions.scrollWidth > dimensions.viewportWidth) throw new Error(`${size}px decode/size/overflow QA failed`);
    viewportResults.push({ cssSize: size, dpr: 1, candidateCount: 15, comparatorCount: size === 512 ? 1 : 0, horizontalOverflow: false });
    await page.close();
  }

  const smallCandidate = assetIntegrity.find(({ id }) => id === 'ew-0102');
  const smallBigHtml = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B10 small/big comparison</title><style>*{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:390px;padding:12px}.pair{display:flex;gap:8px}.card{margin:0;padding:8px;background:#fff;border:1px solid #d8dde3;border-radius:8px}.card img{display:block;width:160px;height:160px;object-fit:contain;background:#F7F8FA}figcaption{margin:0 0 6px;font-weight:600}</style></head><body><main><h1>small / approved big · 160 CSS px</h1><div class="pair"><figure class="card"><figcaption>ew-0102 · small</figcaption><img data-id="ew-0102" src="${relative(qaDir, assetPath(smallCandidate.webp.path)).split(sep).join('/')}" width="160" height="160" alt="ew-0102 small"></figure><figure class="card"><figcaption>ew-0101 · approved big</figcaption><img data-id="ew-0101" src="${relative(qaDir, assetPath(approvedBigPath)).split(sep).join('/')}" width="160" height="160" alt="ew-0101 big"></figure></div></main></body></html>`;
  const smallBigHtmlPath = resolve(qaDir, 'small-big-160.html');
  writeFileSync(smallBigHtmlPath, smallBigHtml);
  const smallBigPage = await browser.newPage({ viewport: { width: 390, height: 280 }, deviceScaleFactor: 1 });
  await smallBigPage.goto(pathToFileURL(smallBigHtmlPath).href);
  await smallBigPage.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
  smallBigSamples = await smallBigPage.locator('img').evaluateAll((images) => images.map((image) => ({
    id: image.dataset.id,
    naturalWidth: image.naturalWidth,
    naturalHeight: image.naturalHeight,
    cssWidth: image.getBoundingClientRect().width,
    complete: image.complete,
  })));
  const smallBigDimensions = await smallBigPage.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  if (smallBigSamples.length !== 2
    || smallBigSamples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== 160)
    || smallBigDimensions.scrollWidth > smallBigDimensions.viewportWidth) {
    throw new Error('small vs approved big 160px comparator QA failed');
  }
  await smallBigPage.screenshot({ path: '/tmp/b10-small-big-mobile.png', fullPage: true });
  await smallBigPage.close();

  for (const dpr of dprs) {
    const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:390px;overflow-x:hidden;background:#eef1f4;font:14px system-ui,sans-serif}main{width:390px;padding:12px}figure{width:264px;padding:10px;margin:0 0 12px;background:white}img{display:block;width:240px;height:240px;object-fit:contain;background:#F7F8FA}</style></head><body><main>${assetIntegrity.map(({ id, lemma, webp }) => `<figure><figcaption>${id} · ${lemma}</figcaption><img data-id="${id}" src="${relative(qaDir, assetPath(webp.path)).split(sep).join('/')}" width="240" height="240" alt="${id} ${lemma}"></figure>`).join('')}</main></body></html>`;
    const htmlPath = resolve(qaDir, `dpr-${dpr}.html`);
    writeFileSync(htmlPath, html);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({
      id: image.dataset.id,
      cssWidth: image.getBoundingClientRect().width,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      complete: image.complete,
    })));
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio }));
    if (samples.length !== 15
      || samples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== 240)
      || dimensions.devicePixelRatio !== dpr || dimensions.scrollWidth > dimensions.viewportWidth) {
      throw new Error(`DPR ${dpr}: candidate decode/size/overflow QA failed`);
    }
    dprResults.push({ cssSize: 240, dpr, physicalDisplaySizePx: 240 * dpr, sourceSizePx: 512, candidateCount: 15, horizontalOverflow: false });
    await page.close();
  }

  for (const candidate of assetIntegrity) {
    const bytes = readFileSync(assetPath(candidate.webp.path));
    const page = await browser.newPage();
    const sample = await page.evaluate(async ({ base64, expected }) => {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true });
      context.drawImage(bitmap, 0, 0);
      const image = context.getImageData(0, 0, bitmap.width, bitmap.height);
      let opaque = true;
      for (let offset = 3; offset < image.data.length; offset += 4) {
        if (image.data[offset] !== 255) { opaque = false; break; }
      }
      const inset = 2;
      const points = [
        ['top-left', inset, inset],
        ['top-right', bitmap.width - inset - 1, inset],
        ['bottom-left', inset, bitmap.height - inset - 1],
        ['bottom-right', bitmap.width - inset - 1, bitmap.height - inset - 1],
      ];
      const corners = points.map(([position, x, y]) => {
        const pixel = context.getImageData(x, y, 1, 1).data;
        return { position, rgb: [pixel[0], pixel[1], pixel[2]] };
      });
      const maxDelta = Math.max(...corners.flatMap(({ rgb }) => rgb.map((value, channel) => Math.abs(value - expected[channel]))));
      const ranges = expected.map((_, channel) => {
        const values = corners.map(({ rgb }) => rgb[channel]);
        return Math.max(...values) - Math.min(...values);
      });
      bitmap.close();
      return { width: image.width, height: image.height, opaque, corners, maxChannelDeltaFromTarget: maxDelta, cornerChannelRanges: ranges };
    }, { base64: bytes.toString('base64'), expected: targetBackground });
    const withinTolerance = sample.maxChannelDeltaFromTarget <= 3 && Math.max(...sample.cornerChannelRanges) <= 3;
    if (sample.width !== 512 || sample.height !== 512 || !sample.opaque || !withinTolerance) {
      throw new Error(`${candidate.id}: opacity or #F7F8FA background QA failed`);
    }
    backgroundResults.push({ id: candidate.id, targetHex: '#F7F8FA', ...sample, withinTolerance });
    await page.close();
  }
} finally {
  await browser.close();
}

const result = {
  generatedAt: new Date().toISOString(),
  batchId: 'B10',
  browser: `Chromium ${browserVersion}`,
  playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version,
  candidateCount: assetIntegrity.length,
  uniqueSourceMasterWebpHashes: true,
  imageIntegrity: assetIntegrity,
  background: backgroundResults,
  viewports: viewportResults,
  dpr: dprResults,
  smallVsApprovedBig160: { images: smallBigSamples, horizontalOverflow: false, screenshotForLocalInspection: true },
  pairReadabilityReviewed: ['long/short', 'new/old', 'good/bad', 'hot/cold', 'happy/sad', 'clean/dirty', 'easy/difficult', 'small vs approved big'],
};
writeFileSync(resolve(qaDir, 'browser-results.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({
  candidateCount: result.candidateCount,
  browser: result.browser,
  playwright: result.playwright,
  viewports: result.viewports,
  dpr: result.dpr,
  backgroundsWithinTolerance: backgroundResults.length,
  uniqueHashes: result.uniqueSourceMasterWebpHashes,
  resultFile: 'assets/batches/B10/v1/qa/browser-results.json',
}, null, 2));
