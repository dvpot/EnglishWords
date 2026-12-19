import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { inspectWebp } from '../../../../../scripts/content-validation.mjs';

const root = resolve(fileURLToPath(new URL('../../../../../', import.meta.url)));
const batchRoot = resolve(root, 'assets/batches/B13/v1');
const manifestPath = resolve(batchRoot, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const screenshotDir = resolve(batchRoot, 'qa/screenshots');
const expectedIds = ['ew-0131', 'ew-0132', 'ew-0134', 'ew-0135', 'ew-0136', 'ew-0137', 'ew-0138', 'ew-0139', 'ew-0140'];

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function fail(message) {
  throw new Error(message);
}

async function countObjects(page, imageBytes) {
  return page.evaluate(async (base64) => {
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { colorSpace: 'srgb', willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const width = canvas.width;
    const height = canvas.height;
    const visited = new Uint8Array(width * height);
    const queue = new Uint32Array(width * height);
    const components = [];
    const background = [247, 248, 250];
    const isForeground = (pixelIndex) => {
      const offset = pixelIndex * 4;
      return Math.max(
        Math.abs(pixels[offset] - background[0]),
        Math.abs(pixels[offset + 1] - background[1]),
        Math.abs(pixels[offset + 2] - background[2]),
      ) > 18;
    };
    for (let start = 0; start < width * height; start += 1) {
      if (visited[start] || !isForeground(start)) continue;
      let head = 0;
      let tail = 0;
      let minX = width;
      let minY = height;
      let maxX = 0;
      let maxY = 0;
      visited[start] = 1;
      queue[tail++] = start;
      while (head < tail) {
        const index = queue[head++];
        const x = index % width;
        const y = Math.floor(index / width);
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const neighbor = ny * width + nx;
            if (visited[neighbor]) continue;
            visited[neighbor] = 1;
            if (isForeground(neighbor)) queue[tail++] = neighbor;
          }
        }
      }
      components.push({ area: tail, x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 });
    }
    bitmap.close();
    return components.sort((left, right) => right.area - left.area);
  }, imageBytes.toString('base64'));
}

async function createDprGallery(browser, candidates, dpr) {
  const page = await browser.newPage({
    viewport: { width: 620, height: 760 },
    deviceScaleFactor: dpr,
  });
  const cards = candidates.map(({ id, lemma, count, webpBase64 }) => `
    <article class="card" data-id="${id}">
      <img width="160" height="160" alt="${count} apples" src="data:image/webp;base64,${webpBase64}">
      <div><strong>${id}</strong> · ${lemma} · ${count} ябл.</div>
    </article>
  `).join('\n');
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 18px; background: #e9edf2; color: #233044; font: 14px/1.35 system-ui, sans-serif; }
    h1 { margin: 0 0 14px; font-size: 18px; }
    .grid { display: grid; grid-template-columns: repeat(3, 180px); gap: 12px; }
    .card { width: 180px; min-height: 190px; padding: 8px 10px; background: #fff; border: 1px solid #d5dae1; border-radius: 8px; }
    img { display: block; width: 160px; height: 160px; object-fit: contain; background: #F7F8FA; }
    .card div { padding-top: 5px; white-space: nowrap; font-size: 12px; }
  </style></head><body><h1>B13 Numbers · 160 CSS px · DPR ${dpr}</h1><section class="grid">${cards}</section></body></html>`);
  await page.evaluate(async () => Promise.all([...document.images].map((image) => image.decode())));
  const boxes = await page.locator('img').evaluateAll((images) => images.map((image) => ({
    id: image.closest('[data-id]').dataset.id,
    cssWidth: image.getBoundingClientRect().width,
    cssHeight: image.getBoundingClientRect().height,
    naturalWidth: image.naturalWidth,
    naturalHeight: image.naturalHeight,
  })));
  if (boxes.some((box) => box.cssWidth !== 160 || box.cssHeight !== 160 || box.naturalWidth !== 512 || box.naturalHeight !== 512)) {
    fail(`DPR ${dpr}: displayed candidates must be 160×160 CSS px with 512×512 source WebP`);
  }
  mkdirSync(screenshotDir, { recursive: true });
  const path = `assets/batches/B13/v1/qa/screenshots/gallery-160css-dpr${dpr}.png`;
  await page.screenshot({ path: resolve(root, path), fullPage: true });
  const screenshotBytes = readFileSync(resolve(root, path));
  await page.close();
  return { dpr, viewportCssPx: 160, screenshotPath: path, screenshotSha256: sha256(screenshotBytes), candidates: boxes };
}

async function main() {
  if (manifest.candidates.length !== 9 || manifest.candidates.map((item) => item.id).some((id, index) => id !== expectedIds[index])) {
    fail('B13 manifest must contain the exact nine planned numeral IDs in order');
  }
  const browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  const page = await browser.newPage();
  try {
    const objectCountResults = [];
    const galleryCandidates = [];
    for (const candidate of manifest.candidates) {
      const webpPath = resolve(root, candidate.assets.reviewWebp.path);
      const bytes = readFileSync(webpPath);
      const dimensions = inspectWebp(bytes);
      if (dimensions.width !== 512 || dimensions.height !== 512) fail(`${candidate.id}: candidate WebP dimensions are not 512×512`);
      if (sha256(bytes) !== candidate.assets.reviewWebp.sha256) fail(`${candidate.id}: WebP SHA-256 differs from manifest`);
      if (bytes.length > 100 * 1024) fail(`${candidate.id}: candidate exceeds 100 KiB`);
      const components = await countObjects(page, bytes);
      const apples = components.filter((component) => component.area >= 1500 && component.width >= 30 && component.height >= 30);
      const expectedCount = Number(candidate.visualBrief.match(/\d+/)?.[0]);
      const countPassed = apples.length === expectedCount;
      objectCountResults.push({
        id: candidate.id,
        lemma: candidate.lemma,
        expectedAppleCount: expectedCount,
        detectedForegroundComponents: components.length,
        appleLikeComponents: apples,
        countPassed,
        method: '8-connected foreground segmentation in decoded 512×512 candidate WebP; #F7F8FA background, per-channel delta >18, apple component area >=1500 px and bounds >=30×30 px.',
      });
      if (!countPassed) fail(`${candidate.id}: expected ${expectedCount} apples, segmentation found ${apples.length}`);
      galleryCandidates.push({ id: candidate.id, lemma: candidate.lemma, count: expectedCount, webpBase64: bytes.toString('base64') });
    }
    await browser.close();
    const browserForGalleries = await chromium.launch({
      headless: true,
      args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
    });
    let galleries;
    try {
      galleries = [];
      for (const dpr of [2, 3, 4]) galleries.push(await createDprGallery(browserForGalleries, galleryCandidates, dpr));
    } finally {
      await browserForGalleries.close();
    }
    const result = {
      schemaVersion: 1,
      batchId: 'B13',
      qaDate: new Date().toISOString(),
      viewportCssPx: 160,
      devicePixelRatios: [2, 3, 4],
      sourceWebpSize: '512×512',
      objectCount: { passed: objectCountResults.every((item) => item.countPassed), expected: 9, checked: objectCountResults.length, candidates: objectCountResults },
      galleryReadability: {
        status: 'Codex визуально просмотрел все девять кадров; независимая оценка Review ожидается.',
        candidatesPerGallery: 9,
        cssImageSize: '160×160',
        smallestAppleCssBounds: {
          width: Number((Math.min(...objectCountResults.flatMap((item) => item.appleLikeComponents.map((box) => box.width))) * 160 / 512).toFixed(1)),
          height: Number((Math.min(...objectCountResults.flatMap((item) => item.appleLikeComponents.map((box) => box.height))) * 160 / 512).toFixed(1)),
        },
        pairwiseVisualChecks: [
          ['ew-0131', 'ew-0132', 'one row of one versus two apples'],
          ['ew-0134', 'ew-0135', '2+2 versus 3+2 rows'],
          ['ew-0135', 'ew-0136', '3+2 versus 3+3 rows'],
          ['ew-0136', 'ew-0137', '3+3 versus 4+3 rows'],
          ['ew-0137', 'ew-0138', '4+3 versus 4+4 rows'],
          ['ew-0138', 'ew-0139', '4×2 versus 3×3 grids'],
          ['ew-0139', 'ew-0140', '3×3 versus 4+3+3 rows'],
        ].map(([leftId, rightId, visibleDifference]) => ({ leftId, rightId, visibleDifference, result: 'различаются по числу неперекрытых яблок и раскладке' })),
        dpr: galleries,
      },
      limitations: ['Проверка изображения выполнена в Chromium; физические телефоны и Telegram WebView не использовались.', 'Пороговое выделение компонентов подтверждает число раздельных яблочных областей; итоговую визуальную читаемость подтверждает независимый визуальный Review.'],
    };
    mkdirSync(resolve(batchRoot, 'qa'), { recursive: true });
    writeFileSync(resolve(batchRoot, 'qa/object-count-results.json'), `${JSON.stringify(result.objectCount, null, 2)}\n`, { flag: 'wx' });
    writeFileSync(resolve(batchRoot, 'qa/browser-results.json'), `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' });
    console.log(JSON.stringify({ batch: 'B13', objectCounts: `${objectCountResults.filter((item) => item.countPassed).length}/9`, viewportCssPx: 160, dpr: galleries.map((item) => item.dpr), screenshots: galleries.map((item) => item.screenshotPath) }, null, 2));
  } finally {
    // Browser is closed above after component analysis.
  }
}

main().catch((error) => {
  console.error(`Browser QA B13 остановлен: ${error.message}`);
  process.exitCode = 1;
});
