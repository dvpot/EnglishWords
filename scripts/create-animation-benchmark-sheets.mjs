import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = join(root, 'assets/animation-pilot/v1');
const staticDir = join(pilotDir, 'benchmark/static');
const outputDir = join(pilotDir, 'benchmark/qa');
mkdirSync(outputDir, { recursive: true });
const entries = [
  { id: 'ew-0040', lemma: 'clock' },
  { id: 'ew-0042', lemma: 'eye' },
  { id: 'ew-0087', lemma: 'drink' },
  { id: 'ew-0133', lemma: 'three' },
];
const browser = await chromium.launch({ headless: true, args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [] });
try {
  const page = await browser.newPage({ viewport: { width: 840, height: 700 }, deviceScaleFactor: 3 });
  const outputs = [];
  for (const { id, lemma } of entries) {
    const variants = [
      ...[65, 82, 92].map((quality) => ({ label: `512px · q${quality}`, file: `${id}-512-q${quality}.webp` })),
      ...[512, 768, 1024].map((size) => ({ label: `${size}px · q82`, file: `${id}-${size}-q82.webp` })),
    ].map((variant) => ({ ...variant, base64: readFileSync(join(staticDir, variant.file)).toString('base64') }));
    assert.equal(variants.length, 6);
    await page.setContent(`<!doctype html><html lang="ru"><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#f7f8fa;color:#344054;font:16px system-ui}h1{margin:0 0 12px;font-size:22px}.grid{display:grid;grid-template-columns:repeat(3,240px);gap:12px}.group{grid-column:1/-1;margin:8px 0 -4px;font-weight:700}.sample{width:240px;margin:0;background:#fff;border:1px solid #d0d5dd;border-radius:8px;overflow:hidden}img{display:block;width:240px;height:240px;object-fit:contain}figcaption{padding:8px;text-align:center}</style><h1>${id} ${lemma} · статический WebP · 240 CSS px / DPR 3</h1><div class="grid"></div></html>`);
    await page.evaluate(async (items) => {
      const grid = document.querySelector('.grid');
      for (const [index, item] of items.entries()) {
        if (index === 0 || index === 3) {
          const heading = document.createElement('div');
          heading.className = 'group';
          heading.textContent = index === 0 ? 'Сравнение качества · 512px' : 'Сравнение разрешения · q82';
          grid.append(heading);
        }
        const figure = document.createElement('figure');
        figure.className = 'sample';
        const image = new Image();
        image.alt = `${item.label} ${item.file}`;
        image.src = `data:image/webp;base64,${item.base64}`;
        const caption = document.createElement('figcaption');
        caption.textContent = item.label;
        figure.append(image, caption);
        grid.append(figure);
        await image.decode();
      }
    }, variants);
    const screenshot = `static-quality-resolution-${id}.png`;
    await page.screenshot({ path: join(outputDir, screenshot), fullPage: true });
    outputs.push({ id, lemma, displaySizeCssPx: 240, dpr: 3, variants: variants.map(({ label, file }) => ({ label, file })), screenshot: `assets/animation-pilot/v1/benchmark/qa/${screenshot}` });
  }
  writeFileSync(join(outputDir, 'static-visual-comparison.json'), `${JSON.stringify({ generatedAt: new Date().toISOString(), browser: { engine: 'Chromium', version: browser.version() }, results: outputs }, null, 2)}\n`);
  console.log(JSON.stringify({ sheets: outputs.length, file: 'assets/animation-pilot/v1/benchmark/qa/static-visual-comparison.json' }, null, 2));
} finally {
  await browser.close();
}
