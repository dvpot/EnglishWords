import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assets = JSON.parse(readFileSync(join(projectRoot, 'data/content/assets-v1.json'), 'utf8'));
const catalog = JSON.parse(readFileSync(join(projectRoot, 'data/content/starter-v1.json'), 'utf8'));
const approved = assets.assets.filter((asset) => asset.status === 'approved');
assert.equal(approved.length, 56, 'Audit baseline must contain exactly 56 approved illustrations');
const entries = new Map(catalog.entries.map((entry) => [entry.id, entry]));
const outputDir = join(projectRoot, 'assets/animation-pilot/v1/review/audit-sheets');
mkdirSync(outputDir, { recursive: true });

const records = approved.map((asset) => {
  const path = join(projectRoot, 'app/public', asset.path);
  const bytes = readFileSync(path);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha256, asset.sha256, `${asset.id}: approved WebP SHA-256 differs from production manifest`);
  const entry = entries.get(asset.id);
  assert.ok(entry, `${asset.id}: catalog entry is missing`);
  return {
    id: asset.id,
    lemma: entry.lemma,
    translation: entry.meaning.ru,
    path: asset.path,
    sha256,
    bytes: bytes.byteLength,
    dataUrl: `data:image/webp;base64,${bytes.toString('base64')}`,
  };
});

const browser = await chromium.launch({
  headless: true,
  args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
});
const outputRecords = [];
try {
  for (const cssSize of [160, 200, 240]) {
    const context = await browser.newContext({ viewport: { width: cssSize * 4 + 64, height: cssSize * 2 + 112 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    for (let offset = 0, sheet = 1; offset < records.length; offset += 8, sheet += 1) {
      const group = records.slice(offset, offset + 8);
      const cards = group.map((record) => `
        <article class="card">
          <img src="${record.dataUrl}" width="${cssSize}" height="${cssSize}" alt="${record.id} ${record.lemma}">
          <div class="label"><strong>${record.id} · ${record.lemma}</strong><span>${record.translation}</span></div>
        </article>`).join('');
      await page.setContent(`<!doctype html><html lang="ru"><meta charset="utf-8"><style>
        *{box-sizing:border-box}body{margin:0;padding:16px;background:#f1f3f5;color:#344054;font:14px/1.35 system-ui,sans-serif}
        h1{font-size:16px;margin:0 0 12px;font-weight:600}.grid{display:grid;grid-template-columns:repeat(4,${cssSize}px);gap:12px}
        .card{width:${cssSize}px;background:#fff;border-radius:8px;padding:4px;box-shadow:0 1px 3px #1822301a}
        img{display:block;width:${cssSize}px;height:${cssSize}px;object-fit:contain;background:#f7f8fa}
        .label{padding:6px 4px 4px;display:flex;justify-content:space-between;gap:4px;font-size:12px;white-space:nowrap}
        .label span{color:#667085;overflow:hidden;text-overflow:ellipsis}
      </style><h1>Утверждённые иллюстрации · ${cssSize} CSS px · DPR 1 · ${sheet}/7</h1><main class="grid">${cards}</main></html>`);
      const filename = `mobile-${cssSize}-sheet-${String(sheet).padStart(2, '0')}.jpg`;
      const path = join(outputDir, filename);
      await page.screenshot({ path, type: 'jpeg', quality: 90, fullPage: true });
      outputRecords.push({ path: filename, cssPx: cssSize, deviceScaleFactor: 1, ids: group.map(({ id }) => id) });
    }
    await context.close();
  }
} finally {
  await browser.close();
}

const manifest = {
  generatedAt: new Date().toISOString(),
  source: 'data/content/assets-v1.json + app/public approved WebP',
  approvedCount: approved.length,
  render: { browser: 'Playwright Chromium', deviceScaleFactors: [1], cssSizes: [160, 200, 240], columns: 4, cardsPerSheet: 8 },
  items: records.map(({ id, lemma, translation, path, sha256, bytes }) => ({ id, lemma, translation, path, sha256, bytes })),
  sheets: outputRecords,
};
writeFileSync(join(outputDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync(join(outputDir, 'README.md'), [
  '# Листы мобильного аудита',
  '',
  'Сгенерировано командой node scripts/create-animation-audit-sheets.mjs.',
  '',
  '56 approved WebP показаны при ширине изображения 160, 200 и 240 CSS px. Каждый лист содержит 8 карточек в исходном порядке каталога. Перед снимками скрипт сверяет SHA-256 каждого WebP с assets-v1.json. Рендер — закреплённый Playwright Chromium при DPR 1; высокую плотность экранов отдельно проверяет пилот девяти кандидатов. Исходные утверждённые файлы скрипт не изменяет.',
  '',
].join('\n'));
console.log(JSON.stringify({ approved: approved.length, sheets: outputRecords.length, outputDir: 'assets/animation-pilot/v1/review/audit-sheets' }, null, 2));
