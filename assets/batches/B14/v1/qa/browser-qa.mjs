import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(fileURLToPath(new URL('../../../../../', import.meta.url)));
const batch = resolve(root, 'assets/batches/B14/v1');
const candidateIds = ['ew-0141', 'ew-0142', 'ew-0144', 'ew-0145', 'ew-0146', 'ew-0147', 'ew-0148', 'ew-0149', 'ew-0150'];
const allItems = [
  ...candidateIds.map((id) => ({ id, kind: 'candidate', src: `review-webp/${id}.webp` })),
  { id: 'ew-0143', kind: 'approved-style-reference', src: null },
];
const data = allItems.map((item) => {
  const path = item.src
    ? resolve(batch, item.src)
    : resolve(root, 'app/public/assets/vocabulary/ew-0143.webp');
  return { ...item, path, base64: readFileSync(path).toString('base64') };
});
const labelById = {
  'ew-0141': 'in',
  'ew-0142': 'on',
  'ew-0144': 'near',
  'ew-0145': 'behind',
  'ew-0146': 'in front of',
  'ew-0147': 'between',
  'ew-0148': 'next to',
  'ew-0149': 'up',
  'ew-0150': 'down',
  'ew-0143': 'under · approved reference',
};
const gridData = data.map(({ id, kind, base64 }) => ({ id, kind, label: labelById[id], src: `data:image/webp;base64,${base64}` }));
const browser = await chromium.launch({
  headless: true,
  args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
});
const report = {
  batch: 'B14',
  candidateCount: candidateIds.length,
  styleReference: 'ew-0143 under',
  playwright: JSON.parse(readFileSync(resolve(root, 'node_modules/playwright/package.json'), 'utf8')).version,
  chromium: browser.version(),
  cssSizes: [160, 200, 240],
  devicePixelRatios: [2, 3, 4],
  viewportSamples: [],
  screenshots: [],
  pairComparison: null,
};

function galleryHtml(size) {
  const figures = gridData.map((item) => `<figure data-id="${item.id}" data-kind="${item.kind}"><img alt="${item.label}" src="${item.src}"><figcaption>${item.id} · ${item.label}</figcaption></figure>`).join('');
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}html,body{margin:0;background:#f7f8fa;color:#344054;font:12px/1.35 system-ui,sans-serif}
    body{padding:16px}.grid{display:grid;grid-template-columns:repeat(3,${size}px);gap:12px}
    figure{margin:0;width:${size}px}img{display:block;width:${size}px;height:${size}px;object-fit:contain;background:#f7f8fa}
    figcaption{min-height:32px;padding-top:4px;overflow-wrap:anywhere}
  </style></head><body><main class="grid">${figures}</main></body></html>`;
}

async function getImageMetrics(page) {
  return page.evaluate(() => {
    function colorBounds(id, predicate) {
      const image = document.querySelector(`figure[data-id="${id}"] img`);
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(image, 0, 0);
      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
      let minX = width;
      let maxX = -1;
      let minY = height;
      let maxY = -1;
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const index = (y * width + x) * 4;
          if (!predicate(data[index], data[index + 1], data[index + 2])) continue;
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
      }
      if (maxX < 0) throw new Error(`no matching pixels found for ${id}`);
      return { minX, maxX, minY, maxY };
    }
    const red = (r, g, b) => r - g >= 40 && r - b >= 40;
    const blue = (r, g, b) => b - r >= 40 && g - r >= 30 && b - g >= 20;
    const nearRed = colorBounds('ew-0144', red);
    const nearBlue = colorBounds('ew-0144', blue);
    const nextRed = colorBounds('ew-0148', red);
    const nextBlue = colorBounds('ew-0148', blue);
    return {
      near: { ball: nearRed, box: nearBlue, horizontalGapPx: nearRed.minX - nearBlue.maxX - 1 },
      nextTo: { ball: nextRed, box: nextBlue, horizontalGapPx: nextRed.minX - nextBlue.maxX - 1 },
    };
  });
}

try {
  for (const cssSize of report.cssSizes) {
    for (const devicePixelRatio of report.devicePixelRatios) {
      const context = await browser.newContext({
        viewport: { width: cssSize * 3 + 56, height: 4 * (cssSize + 44) + 32 },
        deviceScaleFactor: devicePixelRatio,
      });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.setContent(galleryHtml(cssSize), { waitUntil: 'load' });
      const sample = await page.evaluate(({ expectedSize, expectedIds }) => {
        const figures = [...document.querySelectorAll('figure')];
        const imgs = [...document.images];
        const widths = figures.filter((figure) => figure.dataset.kind === 'candidate').map((figure) => {
          const rect = figure.querySelector('img').getBoundingClientRect();
          return { id: figure.dataset.id, width: rect.width, height: rect.height };
        });
        return {
          imageCount: imgs.length,
          candidateCount: figures.filter((figure) => figure.dataset.kind === 'candidate').length,
          allImagesDecoded: imgs.every((image) => image.complete && image.naturalWidth === 512 && image.naturalHeight === 512),
          candidateIds: figures.filter((figure) => figure.dataset.kind === 'candidate').map((figure) => figure.dataset.id),
          renderedSizes: widths,
          noHorizontalOverflow: document.documentElement.scrollWidth <= window.innerWidth,
          expectedSize,
          expectedIds,
        };
      }, { expectedSize: cssSize, expectedIds: candidateIds });
      if (!sample.allImagesDecoded || sample.candidateCount !== 9 || sample.imageCount !== 10) {
        throw new Error(`failed decode/count checks at ${cssSize}px DPR${devicePixelRatio}`);
      }
      if (sample.candidateIds.join(',') !== candidateIds.join(',')) throw new Error('candidate order/coverage mismatch');
      if (!sample.noHorizontalOverflow) throw new Error(`horizontal overflow at ${cssSize}px DPR${devicePixelRatio}`);
      if (sample.renderedSizes.some((item) => item.width !== cssSize || item.height !== cssSize)) {
        throw new Error(`CSS image dimensions mismatch at ${cssSize}px DPR${devicePixelRatio}`);
      }
      if (pageErrors.length) throw new Error(`browser errors at ${cssSize}px DPR${devicePixelRatio}: ${pageErrors.join('; ')}`);
      report.viewportSamples.push({ cssSize, devicePixelRatio, devicePixelWidth: cssSize * devicePixelRatio, ...sample, pageErrors });

      const shouldCapture = (cssSize === 160)
        || (devicePixelRatio === 3 && (cssSize === 200 || cssSize === 240));
      if (shouldCapture) {
        const screenshotPath = resolve(batch, `qa/screenshots/gallery-${cssSize}css-dpr${devicePixelRatio}.png`);
        await page.screenshot({ path: screenshotPath, fullPage: true });
        report.screenshots.push(screenshotPath.replace(`${root}/`, ''));
      }
      if (cssSize === 160 && devicePixelRatio === 3) report.pairComparison = await getImageMetrics(page);
      await context.close();
    }
  }

  const pair = report.pairComparison;
  if (!pair || pair.near.horizontalGapPx < 32 || pair.near.horizontalGapPx - pair.nextTo.horizontalGapPx < 32) {
    throw new Error(`near/next-to gap is not sufficiently distinct: ${JSON.stringify(pair)}`);
  }
  report.status = 'passed';
  report.pairComparison.reviewRule = 'near gap is at least 32 source px and at least 32 px larger than next-to gap';
  const resultPath = resolve(batch, 'qa/browser-results.json');
  writeFileSync(resultPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ resultPath, status: report.status, viewportSamples: report.viewportSamples.length, screenshots: report.screenshots, pairComparison: report.pairComparison }, null, 2));
} finally {
  await browser.close();
}
