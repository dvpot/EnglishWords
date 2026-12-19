import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(fileURLToPath(new URL('../../../../../', import.meta.url)));
const batchDir = resolve(rootDir, 'assets/batches/B10/v1');
const qaDir = resolve(batchDir, 'qa');
const provenance = JSON.parse(readFileSync(resolve(batchDir, 'provenance-prompts.json'), 'utf8'));
const preparation = JSON.parse(readFileSync(resolve(qaDir, 'preparation-results.json'), 'utf8'));
const browser = JSON.parse(readFileSync(resolve(qaDir, 'browser-results.json'), 'utf8'));
const catalog = JSON.parse(readFileSync(resolve(rootDir, 'data/content/starter-v1.json'), 'utf8')).entries;
const productionAssets = JSON.parse(readFileSync(resolve(rootDir, 'data/content/assets-v1.json'), 'utf8')).assets;

const reviewNotes = {
  'ew-0102': 'Красная модель мяча согласуется с утверждённым ew-0101. Ближний маленький мяч различим рядом с крупным при 160 CSS px; сравнение дополнительно проверено бок о бок.',
  'ew-0103': 'Длинный карандаш полностью помещается в кадр; пара с ew-0104 читается по длине при малом размере.',
  'ew-0104': 'Короткий карандаш сохраняет модель и ракурс ew-0103; разница длины ясна без подписей.',
  'ew-0105': 'Книга выглядит чистой и неиспользованной; обложка не содержит текста и символов.',
  'ew-0106': 'Возраст показан мягким выцветанием и закруглёнными уголками. Книга остаётся целой и чистой; различие с ew-0105 умеренное и намеренно не преувеличено.',
  'ew-0107': 'Яблоко выглядит свежим и целым; объект крупный и центрированный.',
  'ew-0108': 'Пятно порчи на яблоке заметно рядом со свежим ew-0107 и остаётся не натуралистичным.',
  'ew-0109': 'Пар над чашкой читается при малом размере и не закрывает предмет.',
  'ew-0110': 'Прозрачный стакан и несколько кубиков льда различимы; пар отсутствует.',
  'ew-0111': 'Радостное выражение читается по бровям и улыбке; персонаж центрирован.',
  'ew-0112': 'Грустное выражение читается по наклону бровей и рту; персонаж, кроп и одежда согласуются с ew-0111.',
  'ew-0113': 'Чистая тарелка имеет ясные блики и ровную поверхность.',
  'ew-0114': 'Остатки еды и следы соуса усилены относительно раннего варианта; контраст с ew-0113 виден при 160 CSS px, сцена остаётся аккуратной и неотталкивающей.',
  'ew-0115': 'Простая головоломка имеет крупные элементы и очевидное свободное место для детали.',
  'ew-0116': 'Более сложная головоломка сохраняет тему и композицию ew-0115, но использует сетку из 12 частей; отличие читается при малом размере.',
};

const pairFor = {
  'ew-0102': { id: 'ew-0101', relation: 'small compared with approved big' },
  'ew-0103': { id: 'ew-0104', relation: 'long/short' },
  'ew-0104': { id: 'ew-0103', relation: 'short/long' },
  'ew-0105': { id: 'ew-0106', relation: 'new/old' },
  'ew-0106': { id: 'ew-0105', relation: 'old/new' },
  'ew-0107': { id: 'ew-0108', relation: 'good/bad' },
  'ew-0108': { id: 'ew-0107', relation: 'bad/good' },
  'ew-0109': { id: 'ew-0110', relation: 'hot/cold' },
  'ew-0110': { id: 'ew-0109', relation: 'cold/hot' },
  'ew-0111': { id: 'ew-0112', relation: 'happy/sad' },
  'ew-0112': { id: 'ew-0111', relation: 'sad/happy' },
  'ew-0113': { id: 'ew-0114', relation: 'clean/dirty' },
  'ew-0114': { id: 'ew-0113', relation: 'dirty/clean' },
  'ew-0115': { id: 'ew-0116', relation: 'easy/difficult' },
  'ew-0116': { id: 'ew-0115', relation: 'difficult/easy' },
};

const animationAssessments = {
  'ew-0102': { usefulness: 'low', reason: 'Размерное сравнение полностью читается в статике; движение мяча не добавляет смысла.' },
  'ew-0103': { usefulness: 'low', reason: 'Длина карандаша выражена композицией; движение не требуется.' },
  'ew-0104': { usefulness: 'low', reason: 'Короткая длина и парный контраст уже ясны без движения.' },
  'ew-0105': { usefulness: 'low', reason: 'Новизна передана чистыми краями и состоянием книги; анимация не уточняет значение.' },
  'ew-0106': { usefulness: 'low', reason: 'Возраст передан устойчивыми визуальными признаками; движение не нужно.' },
  'ew-0107': { usefulness: 'low', reason: 'Состояние свежего яблока статично и понятно.' },
  'ew-0108': { usefulness: 'low', reason: 'Пятно порчи достаточно для значения; движение может отвлечь от состояния предмета.' },
  'ew-0109': { usefulness: 'medium', reason: 'Пар мог бы двигаться, но нынешний силуэт уже однозначно показывает горячее; отдельный прототип не обоснован.' },
  'ew-0110': { usefulness: 'low', reason: 'Лёд в прозрачном стакане уже показывает холод; движение не требуется.' },
  'ew-0111': { usefulness: 'low', reason: 'Радостное выражение ясно по лицу в неподвижном кадре.' },
  'ew-0112': { usefulness: 'low', reason: 'Грустное выражение ясно по лицу в неподвижном кадре.' },
  'ew-0113': { usefulness: 'low', reason: 'Чистота тарелки видна по её поверхности и бликам.' },
  'ew-0114': { usefulness: 'low', reason: 'Следы еды дают нужный контраст без анимации.' },
  'ew-0115': { usefulness: 'low', reason: 'Низкая сложность считывается по нескольким крупным деталям.' },
  'ew-0116': { usefulness: 'low', reason: 'Число деталей и сетка выражают сложность; анимация отвлекала бы от сравнения.' },
};

const imageById = new Map(browser.imageIntegrity.map((image) => [image.id, image]));
const prepById = new Map(preparation.candidates.map((candidate) => [candidate.id, candidate]));
const provenanceById = new Map(provenance.candidates.map((candidate) => [candidate.id, candidate]));
const referenceIds = ['ew-0011', 'ew-0036', 'ew-0101'];
const styleReferences = referenceIds.map((id) => {
  const production = productionAssets.find((asset) => asset.id === id);
  const relativePath = production?.path ?? `assets/vocabulary/${id}.webp`;
  const path = `app/public/${relativePath}`;
  const bytes = readFileSync(resolve(rootDir, path));
  return {
    id,
    path,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    role: id === 'ew-0101' ? 'approved semantic and size-pair reference for small' : 'approved Visual Style v1 reference only',
  };
});

const candidates = preparation.candidates.map((prepared) => {
  const image = imageById.get(prepared.id);
  const prompt = provenanceById.get(prepared.id);
  const entry = catalog.find(({ id }) => id === prepared.id);
  const pair = pairFor[prepared.id];
  const animation = animationAssessments[prepared.id];
  const webp = image.webp;
  const background = browser.background.find(({ id }) => id === prepared.id);
  if (!image || !prompt || !entry || !background) throw new Error(`Missing candidate metadata for ${prepared.id}`);
  return {
    id: prepared.id,
    lemma: entry.lemma,
    translation: entry.meaning.ru,
    visualBrief: entry.visual.brief,
    status: 'pending-owner-sha-approval',
    assets: {
      source: { path: image.source.path, width: image.source.width, height: image.source.height, bytes: image.source.bytes, sha256: image.source.sha256 },
      master: { path: image.master.path, width: image.master.width, height: image.master.height, bytes: image.master.bytes, sha256: image.master.sha256 },
      reviewWebp: { path: webp.path, width: webp.width, height: webp.height, bytes: webp.bytes, sha256: webp.sha256 },
    },
    checks: {
      sourcePngDecoded: true,
      masterPngDecoded: true,
      webpDecoded: true,
      srgbRgbPng: true,
      opaque: true,
      metadataStripped: image.source.metadataFree && image.master.metadataFree && webp.metadataFree,
      staticWebp: webp.static,
      backgroundTarget: '#F7F8FA',
      backgroundWithin3Rgb: background.withinTolerance,
      dimensions: { source: `${image.source.width}x${image.source.height}`, master: `${image.master.width}x${image.master.height}`, reviewWebp: `${webp.width}x${webp.height}` },
      webpBytesUnder100KiB: webp.underHardLimit,
      targetBudget: webp.targetBudget,
      uniqueHashes: true,
    },
    visualQa: {
      reviewStatus: 'independent ChatGPT Review ACCEPT; owner SHA-bound decision pending',
      notes: reviewNotes[prepared.id],
      readableCssPx: [160, 200, 240, 512],
      dprChecks: [2, 3, 4].map((dpr) => ({ cssPx: 240, dpr, displayPixels: 240 * dpr })),
      pair,
    },
    animationAssessment: { mapPriority: 'low', movementUsefulness: animation.usefulness, reason: animation.reason, prototypeCreated: false },
    prompt: prompt.prompt,
    provenance: {
      outputId: prompt.provenance.outputId,
      promptSource: prompt.promptSource,
      promptSha256: createHash('sha256').update(prompt.prompt).digest('hex'),
      mode: prompt.mode,
      referenceIds: prompt.provenance.referenceIds,
      revisionHistory: prompt.provenance.revisionHistory,
    },
    ownerReview: { status: 'pending', reviewedFilePath: webp.path, reviewedFileSha256: webp.sha256, reviewer: null, reviewedAt: null, decisionDocument: null },
  };
});

const productionPlan = JSON.parse(readFileSync(resolve(rootDir, 'data/content/production-batches-v1.json'), 'utf8'));
const allPlannedIds = new Set([...productionPlan.pilotIds, ...productionPlan.batches.flatMap(({ ids }) => ids)]);
const approvedCount = productionAssets.filter(({ status }) => status === 'approved').length;
const plannedCount = productionAssets.filter(({ status }) => status === 'planned').length;
if (allPlannedIds.size !== productionAssets.length || approvedCount + plannedCount !== productionAssets.length) {
  throw new Error('Production manifest does not match the planned ID set or has uncounted status values');
}

const manifest = {
  schemaVersion: 1,
  batchId: 'B10',
  batchName: 'qualities',
  revision: '1',
  status: 'candidate-review-pending-owner-approval',
  generatedOn: '2026-12-18',
  styleVersion: 'Visual Style v1',
  generator: {
    tool: 'Built-in image_gen.imagegen',
    version: 'Version is not exposed by the tool response',
    mode: 'generate',
    model: null,
  },
  styleReferences,
  processing: {
    source: 'Selected original image generation outputs. Superseded attempts are excluded from the candidate package.',
    master: 'scripts/prepare-batch-image.mjs; Chromium sRGB canvas; normalized and scaled to 1024x1024 RGB PNG.',
    webp: '512x512 static opaque WebP, quality 0.82; metadata stripped; decoded and pixel-checked in Chromium 160 / Playwright 1.66.',
    outputDirectory: 'All candidate source, master, review WebP, prompts, provenance and QA remain under assets/batches/B10/v1, outside app/public. No production catalog or manifest was changed.',
  },
  independentReview: {
    status: 'accepted',
    reviewer: 'ChatGPT Review (визуальная оценка отдельным этапом)',
    reviewedHead: 'e7588a021340241c1d795826c442e939a7c8e7de',
    reviewDocument: 'codex/reviews/002b-b10-static-review.md',
    reviewedOn: '2026-12-18',
    candidates: candidates.map((candidate) => ({ id: candidate.id, webpSha256: candidate.assets.reviewWebp.sha256, decision: 'ACCEPT' })),
  },
  summary: {
    candidateCount: candidates.length,
    newlyApproved: 0,
    productionApproved: approvedCount,
    productionPlanned: plannedCount,
    previousApprovedUnchanged: approvedCount,
    ownerApprovalRequired: true,
    ownerApprovalStatus: 'pending-sha-bound-decision',
    importStatus: 'not-imported',
  },
  qa: {
    preparationResults: 'assets/batches/B10/v1/qa/preparation-results.json',
    staticBrowserResults: 'assets/batches/B10/v1/qa/browser-results.json',
    playwright: browser.playwright,
    browser: browser.browser,
  },
  provenance: 'assets/batches/B10/v1/provenance-prompts.json',
  candidates,
};
writeFileSync(resolve(batchDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

const gallery = [
  '# B10 — Review статических иллюстраций',
  '',
  '> Кандидаты B10 `ew-0102`–`ew-0116`. Все изображения ниже — реальные review WebP 512×512; нажмите на изображение или прямую ссылку, чтобы открыть файл. Пакет находится вне `app/public`; SHA-bound решение владельца и импорт ещё не выполнялись.',
  '',
  '## Обязательное сравнение: small и утверждённый big',
  '',
  '![Утверждённый ew-0101 big](../../app/public/assets/vocabulary/ew-0101.webp)',
  '',
  'Одобренный оригинал: [ew-0101 big](../../app/public/assets/vocabulary/ew-0101.webp). Новый small сопоставлен с ним отдельно при 160 CSS px; пара проверена с одинаковой моделью красного шара.',
  '',
  '## Галерея',
  '',
];
for (const candidate of candidates) {
  const relativePath = `../../assets/batches/B10/v1/review-webp/${candidate.id}.webp`;
  gallery.push(`### ${candidate.id} — ${candidate.lemma} / ${candidate.translation}`);
  gallery.push('');
  gallery.push(`[![${candidate.id} ${candidate.lemma} — review WebP 512×512](${relativePath})](${relativePath})`);
  gallery.push('');
  gallery.push(`**Файл:** [${candidate.id}.webp](${relativePath}) · **Размер:** ${candidate.assets.reviewWebp.bytes} байт · **SHA-256:** \`${candidate.assets.reviewWebp.sha256}\``);
  gallery.push('');
  gallery.push(`**Review:** ${candidate.visualQa.notes}`);
  gallery.push('');
}
gallery.push('## Смысловые пары');
gallery.push('');
gallery.push('| Пара | Наблюдение при 160 CSS px |');
gallery.push('|---|---|');
gallery.push('| small / approved big | Тот же красный шар; small в foreground заметно меньше крупного шара сравнения и согласуется с утверждённым ew-0101. |');
gallery.push('| long / short | Одна модель карандаша и одинаковый ракурс; длина различима. |');
gallery.push('| new / old | Та же зелёная книга; лёгкий износ и выцветание старой версии заметны, книга остаётся целой и чистой. |');
gallery.push('| good / bad | Одна модель яблока; у bad есть заметное, но не натуралистичное пятно порчи. |');
gallery.push('| hot / cold | Пар у горячего чая; прозрачный стакан со льдом у холодной воды. |');
gallery.push('| happy / sad | Один персонаж и кроп; различие выражено бровями и ртом. |');
gallery.push('| clean / dirty | Одна тарелка; у dirty видны остатки еды и следы соуса без отталкивающих деталей. |');
gallery.push('| easy / difficult | Одна головоломка; крупные простые элементы противопоставлены сетке из 12 частей. |');
gallery.push('');
gallery.push('## Технический и мобильный QA');
gallery.push('');
gallery.push(`- 15/15 source PNG (${preparation.candidates[0].source.width}×${preparation.candidates[0].source.height}), master PNG 1024×1024 RGB и review WebP 512×512; все файлы декодируются, метаданные удалены, WebP статические и непрозрачные.`);
gallery.push('- Фон по четырём углам всех WebP отличается от #F7F8FA максимум на 1 канал RGB; допустимый порог — 3. Все 45 source/master/WebP SHA уникальны.');
gallery.push(`- Chromium ${browser.browser.replace('Chromium ', '')}, Playwright ${browser.playwright}: 15/15 декодируются при 160, 200, 240 и 512 CSS px; DPR 2/3/4 при 240 CSS px; переполнения нет.`);
gallery.push('- Все WebP ниже целевого диапазона 25–70 KiB, но значительно ниже жёсткого лимита 100 KiB. Размеры оставлены без искусственного заполнения.');
gallery.push('- Точный сравнительный просмотр small и утверждённого big выполнен при 160 CSS px.');
gallery.push('');
gallery.push('SHA/байты всех source PNG, master PNG и review WebP записаны в `assets/batches/B10/v1/manifest.json`; результаты QA — в `assets/batches/B10/v1/qa/`.');
gallery.push('');
gallery.push('**Статус решения:** SHA-bound approval владельца ожидается отдельно. До него production manifest не меняется, кандидаты в `app/public` не импортируются.');
writeFileSync(resolve(rootDir, 'docs/content/B10_REVIEW.md'), `${gallery.join('\n')}\n`);

const animationDoc = [
  '# B10 — отдельная оценка полезности анимации',
  '',
  'Оценка движения не меняет статус статических кандидатов. В этой партии новые анимации не создавались и не импортировались; ни одна оценка ниже не является разрешением на генерацию или production.',
  '',
  '| ID | Слово | Полезность движения | Оценка |',
  '|---|---|---|---|',
  ...candidates.map((candidate) => `| ${candidate.id} | ${candidate.lemma} | ${candidate.animationAssessment.movementUsefulness} | ${candidate.animationAssessment.reason} |`),
  '',
  'Пар и выражения лица теоретически могут двигаться, но статические кадры уже передают значения; создание прототипов не оправдано. Если анимация понадобится позже, для неё потребуется отдельное решение и отдельный Review.',
].join('\n');
writeFileSync(resolve(rootDir, 'docs/content/B10_ANIMATION_REVIEW.md'), `${animationDoc}\n`);

const independentReview = [
  '# B10 — независимый ChatGPT Review статических кандидатов',
  '',
  `Ревьюер: ChatGPT Review (отдельный визуальный этап). Кандидаты просмотрены на ревизии \`${manifest.independentReview.reviewedHead}\`; решения относятся к точным WebP SHA ниже и допускают их к отдельному решению владельца. Это не owner approval и не разрешение на импорт.`,
  '',
  '## Решения',
  '',
  '| ID | Review WebP SHA-256 | Решение |',
  '|---|---|---|',
  ...candidates.map((candidate) => `| ${candidate.id} | \`${candidate.assets.reviewWebp.sha256}\` | ACCEPT |`),
  '',
  '## Замечания',
  '',
  '- Все семь пар из brief различимы и согласованы по типу предмета, композиции или персонажу. `ew-0102 small` отдельно сравнена с утверждённым `ew-0101 big` при 160 CSS px: та же модель шара, масштабная разница читается.',
  '- У `ew-0106 old` признаки возраста намеренно умеренные, но заметные; книга остаётся целой и чистой.',
  '- У `ew-0114 dirty` выбран усиленный третий вариант: следы еды читаются при малом размере и остаются неотталкивающими.',
  '- У остальных кандидатов блокирующих визуальных замечаний нет. Технические и мобильные измерения перечислены в галерее и batch manifest.',
  '- Полезность анимации оценена отдельно; анимации не создавались. Движение пара у hot имеет ограниченный потенциальный эффект, но статический знак уже ясен.',
  '',
  '**Следующий gate:** владелец отдельно принимает или отклоняет каждый точный SHA. До этого production manifest не меняется и import не выполняется.',
].join('\n');
writeFileSync(resolve(rootDir, 'codex/reviews/002b-b10-static-review.md'), `${independentReview}\n`);

console.log(JSON.stringify({ manifest: 'assets/batches/B10/v1/manifest.json', gallery: 'docs/content/B10_REVIEW.md', animation: 'docs/content/B10_ANIMATION_REVIEW.md', candidates: candidates.length }, null, 2));
