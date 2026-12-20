import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(fileURLToPath(new URL('../../../../../', import.meta.url)));
const batchDir = resolve(rootDir, 'assets/batches/B12/v1');
const manifest = JSON.parse(readFileSync(resolve(batchDir, 'manifest.json'), 'utf8'));
const qa = JSON.parse(readFileSync(resolve(batchDir, 'qa/browser-results.json'), 'utf8'));
const ci = JSON.parse(readFileSync(resolve(batchDir, 'qa/ci-results.json'), 'utf8'));
const candidates = manifest.candidates;
const integrity = new Map(qa.imageIntegrity.map((item) => [item.id, item]));
const dpr = new Map(qa.responsiveComparisons.map((item) => [item.dpr, item]));
const galleryCells = candidates.map((item) => {
  const check = integrity.get(item.id);
  const webp = item.assets.reviewWebp;
  return `<td align="center"><a href="../../${webp.path}"><img src="../../${webp.path}" alt="${item.id} ${item.lemma}" width="160" height="160"></a><br><strong>${item.id} · ${item.lemma}</strong><br>${item.meaningRu}<br><code>${check.webp.bytes} байт · ${check.webp.sha256}</code><br>Мастер SHA-256: <code>${check.master.sha256}</code><br>Source SHA-256: <code>${check.source.sha256}</code><br>Output ID: <code>${item.provenance.outputId}</code><br>Prompt SHA-256: <code>${item.promptSha256}</code></td>`;
});
const galleryRows = [];
for (let index = 0; index < galleryCells.length; index += 3) galleryRows.push(`<tr>${galleryCells.slice(index, index + 3).join('\n')}</tr>`);
const pairLinks = [2, 3, 4].map((value) => `![B12 сравнительные пары, 160 CSS px, DPR ${value}](../../assets/batches/B12/v1/qa/pairs-160-dpr${value}.png)`).join('\n\n');
const paletteLinks = [2, 3, 4].map((value) => `![ew-0121 red и девять кандидатов B12 при 160 CSS px, Chromium DPR ${value}](../../assets/batches/B12/v1/qa/palette-160-dpr${value}.png)`).join('\n\n');
const pairRows = qa.pairwiseColorDistance.map((item) => `| ${item.pair} | [${item.leftRgb.join(', ')}] / [${item.rightRgb.join(', ')}] | ${item.centerDeltaE76} |`).join('\n');
const dprRows = [2, 3, 4].map((value) => {
  const result = dpr.get(value);
  return `| ${value} | ${result.physicalDisplaySizePx}×${result.physicalDisplaySizePx} | ${result.paletteSamples.length} | ${result.pairPage.pairCount} | ${result.horizontalOverflow ? 'есть' : 'нет'} |`;
}).join('\n');
const status = manifest.independentReview.status === 'accepted' ? 'Независимый Review принят; решение владельца по точным SHA ожидается.' : 'Ожидается независимый Review и отдельное SHA-bound решение владельца.';
const reviewHead = manifest.independentReview.reviewedHead ?? 'будет зафиксирован после независимого Review';
const reviewLink = manifest.independentReview.status === 'accepted' ? ` [Review](../../${manifest.independentReview.reviewDocument}) на HEAD \`${reviewHead}\`.` : '';
const assetRows = candidates.map((item) => `| ${item.id} | [source PNG](../../${item.assets.source.path}) · ${item.assets.source.bytes} B · \`${item.assets.source.sha256}\` | [master PNG](../../${item.assets.master.path}) · ${item.assets.master.bytes} B · \`${item.assets.master.sha256}\` | [review WebP](../../${item.assets.reviewWebp.path}) · ${item.assets.reviewWebp.bytes} B · \`${item.assets.reviewWebp.sha256}\` |`).join('\n');

const document = [
  '# B12 — галерея статических иллюстраций',
  '',
  `${status}${reviewLink} Все девять WebP — кандидаты вне \`app/public\`; SHA-bound импорт не выполнялся. Production manifest остаётся **123 approved / 27 planned**. Для B12 анимации не создавались.`,
  '',
  '- Задание: [Task 002B-B12](../../codex/tasks/002b-b12-colors.md).',
  '- Brief: [B12_COLORS.md](B12_COLORS.md).',
  `- Утверждённый неизменяемый эталон: [ew-0121 red](../../app/public/assets/vocabulary/ew-0121.webp), SHA-256 \`${qa.comparator.sha256}\`.`,
  '- [Полные prompt/output provenance](../../assets/batches/B12/v1/provenance-prompts.json), [batch manifest](../../assets/batches/B12/v1/manifest.json), [SHA256SUMS](../../assets/batches/B12/v1/qa/SHA256SUMS).',
  `- Candidate HEAD: \`${reviewHead}\`.`,
  '',
  '## Палитра при 160 CSS px',
  '',
  paletteLinks,
  '',
  '## Пять обязательных сравнений при 160 CSS px',
  '',
  pairLinks,
  '',
  '| Пара | RGB центра шара / фона после WebP декодирования | ΔE76 |',
  '|---|---:|---:|',
  pairRows,
  '',
  'ΔE76 приведена как контрольная дистанция центральных пикселей, а не норматив распознавания. Визуальная оценка опирается на inline-кандидаты и парные снимки. Белый шар проверен отдельно: яркая поверхность, тёмная обводка и нейтральный фон.',
  '',
  '## Отдельные кандидаты и SHA-256',
  '',
  '<table>',
  ...galleryRows,
  '</table>',
  '',
  '## Provenance и файлы',
  '',
  'Все исходники — девять отдельных оригинальных результатов встроенного `image_gen.imagegen`, отредактированных от утверждённого `ew-0121 red` с заменой оттенка сферы. Output ID, точные английские prompts, SHA prompts, target hue и SHA эталона записаны в [provenance-prompts.json](../../assets/batches/B12/v1/provenance-prompts.json). Версия imagegen в ответе инструмента не раскрывается. Каждый PNG-исходник сохранён отдельно; штатная команда `scripts/prepare-batch-image.mjs` сформировала master 1024×1024 RGB и review WebP 512×512, sRGB, opaque, q0.82. Все source/master/WebP SHA и byte counts приведены ниже и в manifest.',
  '',
  '| ID | Source PNG | Master PNG | Review WebP |',
  '|---|---|---|---|',
  assetRows,
  '',
  '## QA и ограничения',
  '',
  '- 9/9 отдельных source PNG, master PNG и WebP побайтно сверены с manifest; SHA source/master/WebP уникальны. Source PNG — квадратные RGB, master — 1024×1024 RGB, WebP — 512×512 static/opaque без EXIF/ICC/XMP; все файлы декодированы Chromium.',
  '- Фон WebP у всех девяти — `#F7F8FA` с проверкой четырёх углов и равномерности; тёмная обводка присутствует и на белом шаре. Жёсткий лимит WebP 100 KiB выполнен; все файлы ниже рекомендованного диапазона 25–70 KiB, padding не добавлялся.',
  '- Все десять сфер, включая утверждённый red, выведены одновременно при 160 CSS px. Пять обязательных пар проверены бок о бок.',
  `- Chromium/Playwright: ${qa.browser} / ${qa.playwright}.`,
  '',
  '| DPR | Физическое представление одного 160 CSS px изображения | Изображений палитры | Сравнительных пар | Горизонтальное переполнение |',
  '|---:|---:|---:|---:|---|',
  dprRows,
  '',
  `Проверка моделирует device pixel ratio в Chromium на статических WebP. Физические iOS/Android/Desktop устройства и Telegram WebView не тестировались. GitHub CI: [Push #${ci.push.runNumber}](${ci.push.url}) и [PR #${ci.pullRequest.runNumber}](${ci.pullRequest.url}) — оба success на candidate HEAD \`${ci.candidateHead}\`.`,
  '',
  '## Gate',
  '',
  `- Static Review: ${manifest.independentReview.status === 'accepted' ? 'принят по каждому SHA; см. Review выше.' : 'ожидается.'}`,
  '- Решение владельца по каждому точному WebP SHA: **ожидается**; [таблица решения](B12_OWNER_DECISION.md).',
  '- Импорт: **не выполнялся**. `data/content/assets-v1.json`, каталог, IPA, examples, `ew-0121` и production runtime не изменялись.',
  '- Animation gate: для B12 статический набор; animation candidates: **0**.',
  '',
].join('\n');

writeFileSync(resolve(rootDir, 'docs/content/B12_REVIEW.md'), document);
console.log(JSON.stringify({ reviewPackage: 'docs/content/B12_REVIEW.md', candidates: candidates.length, independentReview: manifest.independentReview.status, pairs: qa.pairwiseColorDistance.length, dpr: [...dpr.keys()] }, null, 2));
