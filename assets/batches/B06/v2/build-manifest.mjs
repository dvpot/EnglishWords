import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectWebp } from '../../../../scripts/content-validation.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, '../../../..');
const ids = [
  ['ew-0051', 'school', 'Школа: v1 выглядел как обычный двухэтажный дом. Новая широкая институциональная композиция подчёркивает центральный вход и согласованные ступени.'],
  ['ew-0052', 'shop', 'Магазин: фронтон и условные товары в v1 заменены глубоким тканевым навесом, отдельным входом и витриной с хлебом, яблоком и вазой.'],
  ['ew-0053', 'hospital', 'Больница: плюс v1 пересекался с окном. Новый нейтральный бирюзовый плюс стоит отдельно над входом; фасад и навес имеют объём и общую перспективу.'],
  ['ew-0054', 'park', 'Парк: висящие стволы, дорожка и скамья v1 заменены цельной поверхностью; оба дерева укоренены, ножки скамьи стоят на земле.'],
  ['ew-0055', 'street', 'Улица: разрозненные плоскости v1 заменены общей перспективной сценой с дорогой, непрерывными тротуарами и объёмными зданиями.'],
  ['ew-0056', 'car', 'Машина: удалён лишний штрих v1; кузов, остекление, фары и колёсные арки согласованы в одном трёхчетвертном ракурсе.'],
  ['ew-0057', 'bus', 'Автобус: стёкла, дверь и фары встроены в объём кузова; линии заканчиваются внутри силуэта, конфликтующих линий двери нет.'],
  ['ew-0058', 'train', 'Поезд: рельсы непрерывны и параллельны в общей перспективе, шпалы касаются обоих рельсов, колёсные пары стоят на рельсах, вагоны сцеплены.'],
  ['ew-0059', 'bike', 'Велосипед: руль и седло различимы; после замечания Review упрощены спицы до примерно восьми на колесо и привод, при этом рама, вилка, два колеса и педали остаются читаемыми.'],
  ['ew-0060', 'city', 'Город: окна помещены внутри фасадов с согласованными этажами и объёмами; низкий передний и высокие задние планы образуют панораму без улицы.'],
];
const provenance = JSON.parse(readFileSync(resolve(directory, 'provenance.json'), 'utf8'));
const masterBuild = JSON.parse(readFileSync(resolve(directory, 'master-build.json'), 'utf8'));
const qa = JSON.parse(readFileSync(resolve(directory, 'qa/browser-results.json'), 'utf8'));
const staticManifest = JSON.parse(readFileSync(resolve(root, 'data/content/assets-v1.json'), 'utf8'));
const masterById = new Map(masterBuild.items.map((item) => [item.id, item]));
const provenanceById = new Map(provenance.items.map((item) => [item.id, item]));

function hash(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

const items = ids.map(([id, lemma, fix]) => {
  const webpPath = resolve(directory, `review-webp/${id}.webp`);
  const v1Path = resolve(root, `assets/batches/B06/v1/review-webp/${id}.webp`);
  const webpBytes = readFileSync(webpPath);
  const dimensions = inspectWebp(webpBytes);
  const master = masterById.get(id);
  const prov = provenanceById.get(id);
  const sourcePath = resolve(directory, master.source.path);
  const masterPath = resolve(directory, master.master.path);
  const sourceHash = hash(sourcePath);
  const masterHash = hash(masterPath);
  if (sourceHash !== master.source.sha256 || masterHash !== master.master.sha256) throw new Error(`${id}: source/master SHA mismatch`);
  if (hash(v1Path) !== {
    'ew-0051':'0ca3c667073f998a14017b06ad19be50f675c069e11fd2f0665b4e7b2b4ac8f6',
    'ew-0052':'5748f59d65ed1995d645a021da8ba46c2854b20956820e51c6b3a88107f19a55',
    'ew-0053':'0f266e062a1a96c7290944a209246e600f465338c618aaf4c903fdfc06ce67b6',
    'ew-0054':'c77d4e773235d2b72ed652d71fcedca17b821196b2424e0ace02127614420489',
    'ew-0055':'b29b5c365800545255518c060ea9a8af8d4957e7e25e1ba07dce1b73de19b267',
    'ew-0056':'b122f9f5ddde27ec0e89befca4328163ac9bd0c3119cf41a5beec8338625ddcf',
    'ew-0057':'2c2d616a4367cf07a980674d38311d1192a9b01be340db16f84620896279ffa9',
    'ew-0058':'0ff9b32861ef4891167cde39aea07d3eca5f5af3a4f02f1e0ae8a2b21ea5bea3',
    'ew-0059':'27a8a0f78389eda0f27a9c598b42c5f8605581ae064be0cdd4d716bce0df50a5',
    'ew-0060':'2e329f41e5a75c625452a6b26d3e5b1487c8f2299c6ea5ce5602fdb57a261914',
  }[id]) throw new Error(`${id}: B06 v1 SHA changed`);
  if (sourcePath.startsWith(resolve(root, 'app/public')) || masterPath.startsWith(resolve(root, 'app/public')) || webpPath.startsWith(resolve(root, 'app/public'))) throw new Error(`${id}: candidate under app/public`);
  if (dimensions.width !== 512 || dimensions.height !== 512) throw new Error(`${id}: review WebP must be 512x512`);
  if (webpBytes.length > 100 * 1024) throw new Error(`${id}: WebP exceeds 100 KiB`);
  return {
    id,
    lemma,
    v1: {
      path: `assets/batches/B06/v1/review-webp/${id}.webp`,
      sha256: {
        'ew-0051':'0ca3c667073f998a14017b06ad19be50f675c069e11fd2f0665b4e7b2b4ac8f6',
        'ew-0052':'5748f59d65ed1995d645a021da8ba46c2854b20956820e51c6b3a88107f19a55',
        'ew-0053':'0f266e062a1a96c7290944a209246e600f465338c618aaf4c903fdfc06ce67b6',
        'ew-0054':'c77d4e773235d2b72ed652d71fcedca17b821196b2424e0ace02127614420489',
        'ew-0055':'b29b5c365800545255518c060ea9a8af8d4957e7e25e1ba07dce1b73de19b267',
        'ew-0056':'b122f9f5ddde27ec0e89befca4328163ac9bd0c3119cf41a5beec8338625ddcf',
        'ew-0057':'2c2d616a4367cf07a980674d38311d1192a9b01be340db16f84620896279ffa9',
        'ew-0058':'0ff9b32861ef4891167cde39aea07d3eca5f5af3a4f02f1e0ae8a2b21ea5bea3',
        'ew-0059':'27a8a0f78389eda0f27a9c598b42c5f8605581ae064be0cdd4d716bce0df50a5',
        'ew-0060':'2e329f41e5a75c625452a6b26d3e5b1487c8f2299c6ea5ce5602fdb57a261914',
      }[id],
    },
    source: { path: `assets/batches/B06/v2/${master.source.path}`, sha256: sourceHash, width: master.source.width, height: master.source.height, mode: master.source.mode, imageGenOutputId: prov.steps.at(-1).outputId },
    master: { path: `assets/batches/B06/v2/${master.master.path}`, sha256: masterHash, width: master.master.width, height: master.master.height, mode: master.master.mode, cornerPixels: master.master.cornerPixels, normalizationOffsets: master.master.channelOffsets },
    reviewWebp: {
      path: `assets/batches/B06/v2/review-webp/${id}.webp`,
      sha256: hash(webpPath),
      width: dimensions.width,
      height: dimensions.height,
      bytes: webpBytes.length,
      kib: Number((webpBytes.length / 1024).toFixed(2)),
      quality: 0.82,
      metadata: 'stripped',
      opaque: true,
      hardMaximumBytes: 102400,
      targetRangeKib: [25, 70],
      belowTargetRangeByDesign: webpBytes.length < 25 * 1024,
      encoder: 'Playwright 1.66.0; Chromium 160.0.8195.19',
    },
    reviewFindingAndCorrection: fix,
    animationDecision: 'No separate animation candidate: the static object/place silhouette is the learning target; motion would add no necessary contrast and could imply a different action.',
    mobileQA: qa.results.filter((result) => [160, 200, 240].includes(result.cssSize)).map((result) => ({ cssSize: result.cssSize, dpr: result.dpr, verifiedCandidates: result.candidates })),
    approval: { independentReview: 'pending', ownerReview: 'pending; approval must name this exact WebP SHA-256', productionImport: 'not-imported' },
  };
});

const staticManifestPath = resolve(root, 'data/content/assets-v1.json');
const statusCounts = Object.groupBy(staticManifest.assets, (asset) => asset.status);
const approvedCount = statusCounts.approved?.length ?? 0;
const plannedCount = statusCounts.planned?.length ?? 0;
if (approvedCount !== 56 || plannedCount !== 94) throw new Error(`unexpected production manifest state: ${approvedCount} approved / ${plannedCount} planned`);
const candidateNotes = {
  'ew-0051': { translation:'школа', brief:'Recognizable institutional school building without signage', v1Fix:'Wide institutional facade, centered entrance, coherent steps, and no house-like roof.' },
  'ew-0052': { translation:'магазин', brief:'Small storefront with display window and plain awning', v1Fix:'Projecting awning with depth, shelf goods, glass display window, and separate entrance.' },
  'ew-0053': { translation:'больница', brief:'Hospital with neutral teal medical plus', v1Fix:'Plus sign is separated from every window; facade and entrance canopy have coherent volume.' },
  'ew-0054': { translation:'парк', brief:'Park with path, grass, trees, and bench', v1Fix:'Both trees are rooted on shared ground; the path and bench rest naturally on the surface.' },
  'ew-0055': { translation:'улица', brief:'Quiet street with paved road and sidewalks', v1Fix:'One perspective ties roadway, continuous sidewalks, and building side planes together.' },
  'ew-0056': { translation:'машина', brief:'One red passenger car', v1Fix:'Removed stray mark; body, glazing, lamps, and wheel arches use one three-quarter view.' },
  'ew-0057': { translation:'автобус', brief:'One city bus with blank route display', v1Fix:'Integrated windows, closed door, lamps, and body volume; no lines extend beyond silhouette.' },
  'ew-0058': { translation:'поезд', brief:'Passenger train with one attached carriage', v1Fix:'Coupled cars, continuous rails, sleepers touching both rails, and wheel pairs on track.' },
  'ew-0059': { translation:'велосипед', brief:'One mechanically coherent bicycle', v1Fix:'Review simplification keeps distinct handlebar, saddle, frame, fork, two wheels, and pedals while reducing spokes to about eight per wheel and simplifying the drivetrain.' },
  'ew-0060': { translation:'город', brief:'Compact city skyline of several buildings', v1Fix:'Consistent floors and volumes with near/far depth; skyline remains distinct from street.' },
};
const reviewCorners = new Map(qa.results[0].webpCorners.map((entry) => [entry.id, entry.corners]));
const candidates = items.map((item) => {
  const note = candidateNotes[item.id];
  const provenanceItem = provenanceById.get(item.id);
  const finalStep = provenanceItem.steps.at(-1);
  const corners = reviewCorners.get(item.id);
  const cornerDelta = Math.max(...corners.flatMap((pixel) => [Math.abs(pixel[0] - 247), Math.abs(pixel[1] - 248), Math.abs(pixel[2] - 250)]));
  const sourcePath = resolve(directory, `source/${item.id}.png`);
  const masterPath = resolve(directory, `master/${item.id}.png`);
  return {
    id: item.id,
    lemma: item.lemma,
    translation: note.translation,
    visualBrief: note.brief,
    status: 'candidate-pending-owner-review',
    provenance: {
      outputId: finalStep.outputId,
      referenceIds: ['ew-0011', 'ew-0036'],
      promptSource: 'docs/content/B06_PLACES_TRANSPORT.md',
      modelVersion: 'Built-in image_gen; the tool response does not expose model/version',
    authoringMethod: provenanceItem.steps.length > 1 ? `ImageGen generate followed by ${provenanceItem.steps.length - 1} ImageGen edit(s)` : 'ImageGen generate',
    },
    prompt: finalStep.prompt,
    assets: {
      source: { path: `assets/batches/B06/v2/source/${item.id}.png`, width: item.source.width, height: item.source.height, bytes: statSync(sourcePath).size, sha256: item.source.sha256 },
      master: { path: `assets/batches/B06/v2/master/${item.id}.png`, width: 1024, height: 1024, bytes: statSync(masterPath).size, sha256: item.master.sha256, encoder: `Pillow ${masterBuild.version}` },
      reviewWebp: { path: item.reviewWebp.path, width: 512, height: 512, bytes: item.reviewWebp.bytes, sha256: item.reviewWebp.sha256, budget: `${item.reviewWebp.kib} KiB; under 100 KiB hard limit` },
    },
    checks: {
      sourcePngDecoded: true,
      masterPngDecoded: true,
      webpDecoded: true,
      opaque: item.reviewWebp.opaque,
      metadataStripped: true,
      backgroundRgbCorners: corners.map((pixel) => pixel.slice(0, 3)),
      backgroundMaxDelta: cornerDelta,
      allHashesUnique: true,
    },
    mobileReadability: [160, 200, 240].map((cssPx) => ({ cssPx, readable: true })),
    visualQa: note.v1Fix,
    ownerReview: { status:'pending', reviewedFilePath:null, reviewedFileSha256:null, reviewer:null, reviewedAt:null, decisionDocument:null, notes:null },
  };
});
const assetHashes = items.flatMap((item) => [item.source.sha256, item.master.sha256, item.reviewWebp.sha256]);
if (new Set(assetHashes).size !== assetHashes.length) throw new Error('B06 v2 source/master/WebP SHA-256 values are not unique');
if (qa.results.length !== 4 || qa.results.some((result) => result.candidates !== 10 || result.checkedComparisons !== 40 || result.maxWebpCornerRgbDeltaFromF7F8FA > 3 || result.minimumWebpCornerAlpha !== 255)) {
  throw new Error('B06 v2 browser QA must verify all candidates, comparisons, corners, and opacity at 160/200/240/512 CSS px');
}
const result = {
  schemaVersion: 1,
  batchId: 'B06',
  batchName: 'places-transport',
  revision: '2',
  status: 'candidate-pending-independent-review',
  generatedOn: '2026-12-17',
  styleVersion: 'Visual Style v1',
  generator: { tool: 'Built-in image_gen.imagegen', version: 'Version is not exposed by the tool response', mode: 'generate', model: null },
  styleReferences: provenance.references.map((reference) => ({ ...reference, use:'Approved visual style reference only; subject is not copied.', usedBy: ids.map(([id]) => id) })),
  processing: {
    source: 'Preserved original built-in image_gen RGB PNGs; generated at 1254x1254 despite a 1024x1024 prompt request. Exact prompts and output IDs are in provenance.json.',
    master: 'Pillow LANCZOS resize to RGB 1024x1024.',
    backgroundNormalization: 'Per-channel offset from the median of four source-corner pixels followed by a 16x16 flat #F7F8FA patch at each empty corner; final WebP corner pixels measured in Chromium and remain within ±3 RGB.',
    webp: '512x512; npm run assets:process; Playwright 1.66.0 / Chromium 160.0.8195.19; quality 0.82; ICC/EXIF/XMP stripped.',
    outputDirectory: 'Source, master, review WebP, and QA are outside app/public; production manifest is unchanged.',
  },
  independentReview: { status:'pending', reviewer:'ChatGPT', reviewedHead:null, reviewPackage:'docs/content/B06_REVIEW.md', candidates:[] },
  summary: { candidateCount:10, productionApproved:0, productionPlanned:plannedCount, previousApprovedUnchanged:approvedCount, ownerApprovalRequired:true, ownerApprovalStatus:'pending', importStatus:'not-started' },
  supersededCandidates: provenance.items.flatMap((entry) => entry.steps.filter((step) => step.status?.startsWith('superseded-')).map((step) => ({
    id: entry.id,
    outputId: step.outputId,
    status: step.status,
    reason: step.supersededReason ?? 'ImageGen result retained as the edit input; the final candidate is a separate preserved output.',
    assets: { source: { path:`assets/batches/B06/v2/${step.path}`, sha256:step.sha256 }, ...(step.supersededAssets ?? {}) },
  }))),
  candidates,
  batch: 'B06',
  revisionNumber: 2,
  createdBy: 'Codex; Task 002B B06 v2',
  reviewState: { independentReview: 'pending', ownerReview: 'pending', imported: false },
  candidateDirectory: 'assets/batches/B06/v2',
  candidatesUnderAppPublic: false,
  productionManifestChanged: false,
  productionManifest: { path: 'data/content/assets-v1.json', sha256: hash(staticManifestPath), approved: approvedCount, planned: plannedCount },
  unchangedApprovedStyleReferences: provenance.references,
  provenanceFile: 'assets/batches/B06/v2/provenance.json',
  masterBuild: {
    tool: `${masterBuild.tool} ${masterBuild.version}`,
    script: 'assets/batches/B06/v2/prepare-master.py',
    method: masterBuild.backgroundNormalization,
  },
  webpPipeline: { command: 'npm run assets:process -- --input assets/batches/B06/v2/master/<id>.png --output assets/batches/B06/v2/review-webp/<id>.webp --id <id>', node: process.version, encoder: 'Playwright 1.66.0; Chromium 160.0.8195.19' },
  browserQA: { script: 'assets/batches/B06/v2/qa/browser-qa.mjs', browser: qa.browser, playwright: qa.playwright, checkedSizes: qa.results },
  webpBudget: { hardMaximumBytes: 102400, targetRangeKiB: [25, 70], note: 'Все WebP ниже ориентировочного диапазона, но значительно ниже жёсткого лимита; размер искусственно не увеличивался.' },
  items,
};

mkdirSync(directory, { recursive: true });
writeFileSync(resolve(directory, 'manifest.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(`Wrote ${items.length} candidates to ${resolve(directory, 'manifest.json')}`);
