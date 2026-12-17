import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const outputDir = resolve(qaDir, 'captures');
const entries = [
  ['ew-0051', 'school'], ['ew-0052', 'shop'], ['ew-0053', 'hospital'], ['ew-0054', 'park'],
  ['ew-0055', 'street'], ['ew-0056', 'car'], ['ew-0057', 'bus'], ['ew-0058', 'train'],
  ['ew-0059', 'bike'], ['ew-0060', 'city'],
];
const sizes = [160, 200, 240, 512];

function imagePath(source) {
  return pathToFileURL(resolve(rootDir, source)).href;
}

function htmlFor(size) {
  const rows = entries.map(([id, lemma]) => {
    const refs = [
      ['Утверждённый эталон · house', imagePath('app/public/assets/vocabulary/ew-0011.webp'), 'approved-house'],
      ['Утверждённый эталон · cup', imagePath('app/public/assets/vocabulary/ew-0036.webp'), 'approved-cup'],
      ['B06 v1 · отклонённая версия', imagePath(`assets/batches/B06/v1/review-webp/${id}.webp`), 'v1'],
      ['B06 v2 · кандидат', imagePath(`assets/batches/B06/v2/review-webp/${id}.webp`), 'v2'],
    ];
    const figures = refs.map(([label, src, role]) => `<figure><figcaption>${label}</figcaption><img data-id="${id}" data-role="${role}" src="${src}" width="${size}" height="${size}" alt="${id} ${role}"></figure>`).join('');
    return `<article><h2>${id} · ${lemma}</h2><div class="images">${figures}</div></article>`;
  }).join('');
  const pageWidth = Math.max(900, (4 * size) + (3 * 16) + 64);
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>B06 v2 comparison ${size}px</title><style>
    *{box-sizing:border-box}html,body{margin:0;background:#eef1f4;color:#344054;font:14px system-ui,sans-serif}main{width:${pageWidth}px;margin:0 auto;padding:18px}h1{font-size:21px;margin:0 0 6px}header{margin-bottom:16px;color:#5b6673}article{background:#fff;border:1px solid #d8dde3;border-radius:10px;padding:12px;margin:0 0 12px}h2{font-size:15px;margin:0 0 8px}.images{display:grid;grid-template-columns:repeat(4,${size}px);gap:16px}figure{margin:0;width:${size}px}figcaption{height:32px;font-size:12px;line-height:1.2;color:#5b6673}img{display:block;width:${size}px;height:${size}px;object-fit:contain;background:#F7F8FA;border:1px solid #d8dde3;border-radius:4px}footer{margin-top:12px;color:#667085;font-size:12px}
  </style></head><body><main><h1>B06 v2 · сравнение при ${size} × ${size} CSS px</h1><header>Chromium, DPR 1; утверждённые house/cup — стилевые эталоны, v1 показана только для сравнения и остаётся неизменной.</header>${rows}<footer>Скриншот содержит отдельные декодированные WebP-файлы для всех десяти ID при точном CSS-размере ${size} px.</footer></main></body></html>`;
}

async function main() {
  mkdirSync(outputDir, { recursive: true });
  const browser = await chromium.launch({ args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
  const browserVersion = browser.version();
  const results = [];
  try {
    for (const size of sizes) {
      const htmlPath = resolve(qaDir, size === 512 ? 'compare-512.html' : `mobile-${size}.html`);
      writeFileSync(htmlPath, htmlFor(size));
      const page = await browser.newPage({ viewport: { width: Math.max(900, 4 * size + 112), height: 900 }, deviceScaleFactor: 1 });
      await page.goto(pathToFileURL(htmlPath).href);
      await page.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())));
      const samples = await page.locator('img').evaluateAll((images) => images.map((image) => ({
        id: image.dataset.id,
        role: image.dataset.role,
        cssWidth: image.getBoundingClientRect().width,
        cssHeight: image.getBoundingClientRect().height,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
        complete: image.complete,
      })));
      const candidateSamples = samples.filter((sample) => sample.role === 'v2');
      if (candidateSamples.length !== 10 || candidateSamples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== size || sample.cssHeight !== size)) {
        throw new Error(`${size}px: candidate dimensions/decode failed: ${JSON.stringify(candidateSamples)}`);
      }
      const webpPixels = await page.evaluate(async (images) => {
        const results = [];
        for (const image of images) {
          const binary = atob(image.base64);
          const bytes = new Uint8Array(binary.length);
          for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
          const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }));
          const canvas = document.createElement('canvas');
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const context = canvas.getContext('2d', { alpha: true, willReadFrequently: true });
          context.drawImage(bitmap, 0, 0);
          const coordinates = [[0, 0], [511, 0], [0, 511], [511, 511]];
          const corners = coordinates.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data]);
          bitmap.close();
          results.push({ id: image.id, corners });
        }
        return results;
      }, entries.map(([id]) => ({ id, base64: readFileSync(resolve(batchDir, `review-webp/${id}.webp`)).toString('base64') })));
      const cornerDelta = Math.max(...webpPixels.flatMap(({ corners }) => corners.flatMap((pixel) => [
        Math.abs(pixel[0] - 247), Math.abs(pixel[1] - 248), Math.abs(pixel[2] - 250),
      ])));
      const minCornerAlpha = Math.min(...webpPixels.flatMap(({ corners }) => corners.map((pixel) => pixel[3])));
      if (cornerDelta > 3 || minCornerAlpha !== 255) throw new Error(`${size}px: WebP corner color/opacity deviation is ${cornerDelta}/${minCornerAlpha}: ${JSON.stringify(webpPixels)}`);
      if (samples.length !== 40 || samples.some((sample) => !sample.complete || sample.naturalWidth !== 512 || sample.naturalHeight !== 512 || sample.cssWidth !== size || sample.cssHeight !== size)) {
        throw new Error(`${size}px: comparison image dimensions/decode failed`);
      }
      const dimensions = await page.evaluate(() => ({ viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight }));
      if (dimensions.scrollWidth > dimensions.viewport) throw new Error(`${size}px: horizontal overflow ${JSON.stringify(dimensions)}`);
      const screenshot = resolve(outputDir, size === 512 ? 'compare-512.png' : `mobile-${size}.png`);
      await page.screenshot({ path: screenshot, fullPage: true });
      results.push({ cssSize: size, dpr: 1, viewportWidth: dimensions.viewport, pageWidth: dimensions.scrollWidth, pageHeight: dimensions.scrollHeight, checkedComparisons: samples.length, candidates: candidateSamples.length, maxWebpCornerRgbDeltaFromF7F8FA: cornerDelta, minimumWebpCornerAlpha: minCornerAlpha, webpCorners: webpPixels, screenshot: `captures/${size === 512 ? 'compare-512.png' : `mobile-${size}.png`}` });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  const result = { browser: `Chromium ${browserVersion}`, playwright: JSON.parse(readFileSync(resolve(rootDir, 'node_modules/playwright/package.json'), 'utf8')).version, results };
  writeFileSync(resolve(qaDir, 'browser-results.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
}

await main();
