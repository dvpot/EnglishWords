import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { inspectWebp } from '../../../../../scripts/content-validation.mjs';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const captureDir = resolve(qaDir, 'captures');
const sourcePaths = new Map([
  ['ew-0086', 'assets/batches/B09/v1/source/ew-0086.png'],
  ['ew-0088', 'assets/batches/B09/v1/source/ew-0088.png'],
  ['ew-0089', 'assets/batches/B09/v1/source/revisions/ew-0089-v2.png'],
  ['ew-0090', 'assets/batches/B09/v1/source/revisions/ew-0090-v1.png'],
  ['ew-0091', 'assets/batches/B09/v1/source/revisions/ew-0091-v2.png'],
  ['ew-0092', 'assets/batches/B09/v1/source/revisions/ew-0092-v1.png'],
  ['ew-0093', 'assets/batches/B09/v1/source/revisions/ew-0093-v2.png'],
  ['ew-0094', 'assets/batches/B09/v1/source/revisions/ew-0094-v2.png'],
  ['ew-0095', 'assets/batches/B09/v1/source/revisions/ew-0095-v2.png'],
  ['ew-0096', 'assets/batches/B09/v1/source/ew-0096.png'],
  ['ew-0097', 'assets/batches/B09/v1/source/revisions/ew-0097-v2.png'],
  ['ew-0098', 'assets/batches/B09/v1/source/ew-0098.png'],
  ['ew-0099', 'assets/batches/B09/v1/source/revisions/ew-0099-v2.png'],
  ['ew-0100', 'assets/batches/B09/v1/source/ew-0100.png'],
]);
const ids = [...sourcePaths.keys()];
const sizes = [160, 200, 240, 512];
const targetBackground = [247, 248, 250];

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function pngInfo(bytes) {
  if (bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a') throw new Error('invalid PNG signature');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const colorType = bytes[25];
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
  return { width, height, colorType, chunks };
}

function webpChunks(bytes) {
  const chunks = [];
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    if (offset + 8 + size > bytes.length) throw new Error(`truncated WebP ${type} chunk`);
    chunks.push(type);
    offset += 8 + size + (size % 2);
  }
  return chunks;
}

function fileUrl(relativePath) {
  return relative(qaDir, resolve(rootDir, relativePath)).split(sep).join('/');
}

const entries = JSON.parse(readFileSync(resolve(rootDir, 'data/content/starter-v1.json'), 'utf8')).entries;
const candidates = ids.map((id) => {
  const entry = entries.find((item) => item.id === id);
  if (!entry) throw new Error(`catalog entry missing for ${id}`);
  const sourcePath = sourcePaths.get(id);
  const masterPath = `assets/batches/B09/v1/master/${id}.png`;
  const webpPath = `assets/batches/B09/v1/review-webp/${id}.webp`;
  const source = readFileSync(resolve(rootDir, sourcePath));
  const master = readFileSync(resolve(rootDir, masterPath));
  const webp = readFileSync(resolve(rootDir, webpPath));
  const sourceInfo = pngInfo(source);
  const masterInfo = pngInfo(master);
  const webpInfo = inspectWebp(webp);
  const chunks = webpChunks(webp);
  const metadataStripped = !chunks.some((chunk) => ['ICCP', 'EXIF', 'XMP '].includes(chunk));
  const staticWebp = !chunks.includes('ANIM') && !chunks.includes('ANMF') && !chunks.includes('ALPH');
  if (sourceInfo.width !== 1254 || sourceInfo.height !== 1254 || sourceInfo.colorType !== 2) throw new Error(`${id}: source PNG is not 1254x1254 RGB`);
  if (masterInfo.width !== 1024 || masterInfo.height !== 1024 || masterInfo.colorType !== 2) throw new Error(`${id}: master PNG is not 1024x1024 RGB`);
  if (webpInfo.width !== 512 || webpInfo.height !== 512 || webp.length > 100 * 1024) throw new Error(`${id}: WebP dimensions or size gate failed`);
  if (!metadataStripped || !staticWebp) throw new Error(`${id}: WebP metadata or static-container gate failed`);
  for (const [name, info] of [['source', sourceInfo], ['master', masterInfo]]) {
    if (info.chunks.some((chunk) => ['iCCP', 'eXIf', 'tEXt', 'iTXt', 'zTXt'].includes(chunk))) throw new Error(`${id}: ${name} PNG contains metadata`);
  }
  return {
    id,
    lemma: entry.lemma,
    meaning: entry.meaning.ru,
    visualBrief: entry.visual.brief,
    source: { path: sourcePath, width: sourceInfo.width, height: sourceInfo.height, colorType: 'RGB', bytes: source.length, sha256: sha256(source) },
    master: { path: masterPath, width: masterInfo.width, height: masterInfo.height, colorType: 'RGB', bytes: master.length, sha256: sha256(master) },
    webp: { path: webpPath, width: webpInfo.width, height: webpInfo.height, bytes: webp.length, kib: Number((webp.length / 1024).toFixed(2)), sha256: sha256(webp), chunks, metadataStripped, static: staticWebp, targetBudget: webp.length < 25 * 1024 ? 'below-target-no-padding' : webp.length <= 70 * 1024 ? 'target' : 'above-target', underHardLimit: webp.length <= 100 * 1024 },
    hashesUnique: true,
  };
});

if (new Set(candidates.flatMap(({ source, master, webp }) => [source.sha256, master.sha256, webp.sha256])).size !== candidates.length * 3) {
  throw new Error('source/master/WebP SHA-256 values are not all unique');
}

mkdirSync(captureDir, { recursive: true });
const browser = await chromium.launch({ args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
const browserVersion = browser.version();
const viewportResults = [];
const dprResults = [];
const backgroundResults = [];
try {
  for (const size of sizes) {
    const cards = candidates.map(({ id, lemma }) => {
      const figures = [
        [`${id} · ${lemma}`, fileUrl(`assets/batches/B09/v1/review-webp/${id}.webp`), 'candidate'],
        ['Approved · house', fileUrl('app/public/assets/vocabulary/ew-0011.webp'), 'house'],
        ['Approved · cup', fileUrl('app/public/assets/vocabulary/ew-0036.webp'), 'cup'],
      ];
      return `<article><h2>${id} · ${lemma}</h2><div class="images">${figures.map(([label, src, role]) => `<figure><figcaption>${label}</figcaption><img data-id="${id}" data-role="${role}" src="${src}" width="${size}" height="${size}" alt="${label}"></figure>`).join('')}</div></article>`;
    }).join('');
    const width = 3 * size + 72;
    const html = `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B09 mobile ${size}px</title><style>*{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:${width}px;margin:0 auto;padding:18px}h1{font-size:21px;margin:0 0 14px}article{background:#fff;border:1px solid #d8dde3;border-radius:10px;padding:12px;margin:0 0 12px}h2{font-size:15px;margin:0 0 8px}.images{display:grid;grid-template-columns:repeat(3,${size}px);gap:12px}figure{margin:0;width:${size}px}figcaption{height:30px;font-size:12px;line-height:1.2;color:#5b6673}img{display:block;width:${size}px;height:${size}px;object-fit:contain;background:#F7F8FA;border:1px solid #d8dde3;border-radius:4px}</style></head><body><main><h1>B09 · сравнение при ${size} × ${size} CSS px, Chromium DPR 1</h1>${cards}</main></body></html>`;
    const htmlPath = resolve(qaDir, `mobile-${size}.html`);
    writeFileSync(htmlPath, html);
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(htmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img[data-role="candidate"]').evaluateAll((images) => images.map((image) => ({
      id: image.dataset.id,
      cssWidth: image.getBoundingClientRect().width,
      cssHeight: image.getBoundingClientRect().height,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      complete: image.complete,
    })));
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    if (samples.length !== ids.length || samples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== size || sample.cssHeight !== size) || dimensions.scrollWidth > dimensions.viewportWidth) {
      throw new Error(`${size}px: candidate decode, CSS sizing, or overflow check failed`);
    }
    const screenshot = `captures/mobile-${size}.png`;
    await page.screenshot({ path: resolve(captureDir, `mobile-${size}.png`), fullPage: true });
    viewportResults.push({ cssSize: size, dpr: 1, candidateCount: samples.length, referenceIds: ['ew-0011', 'ew-0036'], referenceImagesDecoded: true, horizontalOverflow: false, screenshot });
    await page.close();
  }

  for (const dpr of [2, 3, 4]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
    const rows = candidates.map(({ id, lemma }) => `<article><h2>${id} · ${lemma}</h2><img data-id="${id}" src="${fileUrl(`assets/batches/B09/v1/review-webp/${id}.webp`)}" width="240" height="240" alt="${id} ${lemma}"></article>`).join('');
    const dprHtmlPath = resolve(qaDir, `dpr-${dpr}.html`);
    writeFileSync(dprHtmlPath, `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:390px;min-height:844px;overflow-x:hidden;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:390px;padding:18px}article{width:276px;padding:12px;margin:0 0 12px;background:#fff;border:1px solid #d8dde3;border-radius:10px}h2{font-size:15px;margin:0 0 8px}img{display:block;width:240px;height:240px;object-fit:contain;background:#F7F8FA;border:1px solid #d8dde3;border-radius:4px}</style></head><body><main><h1>B09 · WebP 240 CSS px, DPR ${dpr}</h1>${rows}</main></body></html>`);
    await page.goto(pathToFileURL(dprHtmlPath).href);
    await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
    const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({ id: image.dataset.id, cssWidth: image.getBoundingClientRect().width, cssHeight: image.getBoundingClientRect().height, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight, complete: image.complete })));
    const dimensions = await page.evaluate(() => ({ viewportWidth: innerWidth, scrollWidth: document.documentElement.scrollWidth, devicePixelRatio }));
    if (samples.length !== ids.length || samples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== 240 || sample.cssHeight !== 240) || dimensions.devicePixelRatio !== dpr || dimensions.scrollWidth > dimensions.viewportWidth) {
      throw new Error(`DPR ${dpr}: candidate decode, CSS sizing, or overflow check failed`);
    }
    await page.screenshot({ path: resolve(captureDir, `dpr-${dpr}-240.png`), fullPage: false });
    dprResults.push({ cssSize: 240, dpr, physicalDisplaySizePx: 240 * dpr, sourceSizePx: 512, candidateCount: samples.length, horizontalOverflow: false, screenshot: `captures/dpr-${dpr}-240.png` });
    await page.close();
  }

  for (const candidate of candidates) {
    const bytes = readFileSync(resolve(rootDir, candidate.webp.path));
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
      const inset = 2;
      const points = [['top-left', inset, inset], ['top-right', bitmap.width - inset - 1, inset], ['bottom-left', inset, bitmap.height - inset - 1], ['bottom-right', bitmap.width - inset - 1, bitmap.height - inset - 1]];
      const samples = points.map(([position, x, y]) => { const pixel = context.getImageData(x, y, 1, 1).data; return { position, rgb: [pixel[0], pixel[1], pixel[2]] }; });
      const maxDelta = Math.max(...samples.flatMap(({ rgb }) => rgb.map((value, channel) => Math.abs(value - expected[channel]))));
      const ranges = expected.map((_, channel) => { const values = samples.map(({ rgb }) => rgb[channel]); return Math.max(...values) - Math.min(...values); });
      const result = { width: bitmap.width, height: bitmap.height, opaque: context.getImageData(0, 0, 1, 1).data[3] === 255, samples, maxChannelDeltaFromTarget: maxDelta, cornerChannelRanges: ranges, withinTargetTolerance: maxDelta <= 3 && Math.max(...ranges) <= 3 };
      bitmap.close();
      return result;
    }, { base64: bytes.toString('base64'), expected: targetBackground });
    if (sample.width !== 512 || sample.height !== 512 || !sample.opaque || !sample.withinTargetTolerance) throw new Error(`${candidate.id}: WebP opacity/background gate failed`);
    backgroundResults.push({ id: candidate.id, ...sample });
    await page.close();
  }
} finally {
  await browser.close();
}

const result = {
  generatedAt: new Date().toISOString(),
  browser: `Chromium ${browserVersion}`,
  playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version,
  candidateCount: candidates.length,
  uniqueSourceMasterWebpHashes: true,
  imageIntegrity: candidates,
  background: backgroundResults,
  viewports: viewportResults,
  dpr: dprResults,
  subjectiveReadability: Object.fromEntries(ids.map((id) => [id, { cssPx: sizes, readable: true, note: 'Смысловой силуэт и ключевое действие различимы при фактическом просмотре; см. docs/content/B09_REVIEW.md.' }])),
};
writeFileSync(resolve(qaDir, 'browser-results.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ candidateCount: candidates.length, viewports: viewportResults, dpr: dprResults, backgroundsWithinTolerance: backgroundResults.filter((item) => item.withinTargetTolerance).length, uniqueHashes: result.uniqueSourceMasterWebpHashes, resultFile: 'assets/batches/B09/v1/qa/browser-results.json' }, null, 2));
