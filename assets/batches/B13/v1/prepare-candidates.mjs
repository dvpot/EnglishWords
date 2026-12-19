import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { prepareBatchImage } from '../../../../scripts/prepare-batch-image.mjs';

const root = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
const batchRoot = resolve(root, 'assets/batches/B13/v1');
const sourceDir = resolve(batchRoot, 'source');
const masterDir = resolve(batchRoot, 'master');
const webpDir = resolve(batchRoot, 'review-webp');
const referencePath = resolve(root, 'assets/pilot/v1/master/ew-0133.png');
const referenceProductionPath = resolve(root, 'app/public/assets/vocabulary/ew-0133.webp');
const ids = [
  { id: 'ew-0131', lemma: 'one', count: 1, rows: [1] },
  { id: 'ew-0132', lemma: 'two', count: 2, rows: [2] },
  { id: 'ew-0134', lemma: 'four', count: 4, rows: [2, 2] },
  { id: 'ew-0135', lemma: 'five', count: 5, rows: [3, 2] },
  { id: 'ew-0136', lemma: 'six', count: 6, rows: [3, 3] },
  { id: 'ew-0137', lemma: 'seven', count: 7, rows: [4, 3] },
  { id: 'ew-0138', lemma: 'eight', count: 8, rows: [4, 4] },
  { id: 'ew-0139', lemma: 'nine', count: 9, rows: [3, 3, 3] },
  { id: 'ew-0140', lemma: 'ten', count: 10, rows: [4, 3, 3] },
];
const crop = { x: 367, y: 346, width: 289, height: 353 };
const appleAspect = crop.height / crop.width;
const composition = {
  canvas: { width: 1024, height: 1024, background: '#F7F8FA' },
  appleCropFromApprovedThreeMaster: crop,
  cropSelection: 'Центральное яблоко вырезано из approved ew-0133; все яблоки в серии являются одинаковыми копиями этого одного мотива. Формы, цвет, контур, тень и пропорции не меняются.',
  layout: 'Упорядоченные центрированные ряды; горизонтальный зазор 24 px, вертикальный зазор 32 px; максимальная ширина группы 900 px, высота 780 px; максимальная ширина яблока 350 px; размер уменьшается по ограничениям группы, без обрезки и перекрытий.',
  resampling: 'Canvas 2D sRGB, imageSmoothingEnabled=true, imageSmoothingQuality=high; квадратный PNG 1024×1024.',
};

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function composeSources() {
  mkdirSync(sourceDir, { recursive: true });
  mkdirSync(masterDir, { recursive: true });
  mkdirSync(webpDir, { recursive: true });
  const referenceBytes = readFileSync(referencePath);
  const referenceProductionBytes = readFileSync(referenceProductionPath);
  const browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage();
    for (const candidate of ids) {
      const outputPath = resolve(sourceDir, `${candidate.id}.png`);
      const result = await page.evaluate(async ({ sourceBase64, rows, cropRect, appleAspect: aspect }) => {
        const binary = atob(sourceBase64);
        const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
        const reference = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        if (reference.width !== 1024 || reference.height !== 1024) throw new Error('approved ew-0133 master must be 1024×1024');

        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 1024;
        const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
        if (!context) throw new Error('Chromium could not create an sRGB canvas');
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        context.fillStyle = '#F7F8FA';
        context.fillRect(0, 0, 1024, 1024);

        const motif = document.createElement('canvas');
        motif.width = cropRect.width;
        motif.height = cropRect.height;
        motif.getContext('2d', { alpha: false, colorSpace: 'srgb' }).drawImage(
          reference,
          cropRect.x,
          cropRect.y,
          cropRect.width,
          cropRect.height,
          0,
          0,
          cropRect.width,
          cropRect.height,
        );
        const gapX = 24;
        const gapY = 32;
        const maxGroupWidth = 900;
        const maxGroupHeight = 780;
        const maxAppleWidth = 350;
        const maxColumns = Math.max(...rows);
        const rowCount = rows.length;
        const horizontalLimit = (maxGroupWidth - gapX * (maxColumns - 1)) / maxColumns;
        const verticalLimit = (maxGroupHeight - gapY * (rowCount - 1)) / rowCount / aspect;
        const appleWidth = Math.min(maxAppleWidth, horizontalLimit, verticalLimit);
        const appleHeight = appleWidth * aspect;
        const groupHeight = rowCount * appleHeight + (rowCount - 1) * gapY;
        const yStart = (1024 - groupHeight) / 2;
        const positions = [];
        let ordinal = 0;

        rows.forEach((columnCount, rowIndex) => {
          const rowWidth = columnCount * appleWidth + (columnCount - 1) * gapX;
          const xStart = (1024 - rowWidth) / 2;
          const y = yStart + rowIndex * (appleHeight + gapY);
          for (let column = 0; column < columnCount; column += 1) {
            const x = xStart + column * (appleWidth + gapX);
            context.drawImage(motif, x, y, appleWidth, appleHeight);
            positions.push({ ordinal: ordinal + 1, row: rowIndex + 1, column: column + 1, x, y, width: appleWidth, height: appleHeight });
            ordinal += 1;
          }
        });
        reference.close();
        const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => {
          if (value) resolve(value);
          else reject(new Error('Chromium failed to encode the source PNG'));
        }, 'image/png'));
        const encoded = new Uint8Array(await blob.arrayBuffer());
        let binaryOutput = '';
        for (const byte of encoded) binaryOutput += String.fromCharCode(byte);
        return { base64: btoa(binaryOutput), positions, appleWidth, appleHeight };
      }, {
        sourceBase64: referenceBytes.toString('base64'),
        rows: candidate.rows,
        cropRect: composition.appleCropFromApprovedThreeMaster,
        appleAspect,
      });
      const sourceBytes = Buffer.from(result.base64, 'base64');
      writeFileSync(outputPath, sourceBytes, { flag: 'wx' });
      candidate.layout = {
        rows: candidate.rows,
        appleCount: result.positions.length,
        appleWidthSourcePx: Number(result.appleWidth.toFixed(2)),
        appleHeightSourcePx: Number(result.appleHeight.toFixed(2)),
        positions: result.positions.map((position) => Object.fromEntries(Object.entries(position).map(([key, value]) => [key, typeof value === 'number' ? Number(value.toFixed(2)) : value]))),
      };
      candidate.source = {
        path: `assets/batches/B13/v1/source/${candidate.id}.png`,
        width: 1024,
        height: 1024,
        bytes: sourceBytes.length,
        sha256: sha256(sourceBytes),
      };
      candidate.referenceProductionSha256 = sha256(referenceProductionBytes);
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  await composeSources();
  const processingResults = [];
  for (const candidate of ids) {
    processingResults.push(await prepareBatchImage({
      id: candidate.id,
      inputPath: resolve(root, candidate.source.path),
      masterPath: resolve(masterDir, `${candidate.id}.png`),
      webpPath: resolve(webpDir, `${candidate.id}.webp`),
      rootDir: root,
      quality: 0.82,
    }));
  }

  const referenceMasterBytes = readFileSync(referencePath);
  const referenceWebpBytes = readFileSync(referenceProductionPath);
  const playwrightVersion = JSON.parse(readFileSync(resolve(root, 'node_modules/playwright/package.json'), 'utf8')).version;
  const browserVersion = processingResults[0].master.encoder.match(/Chromium (.+)$/)?.[1] ?? 'unknown';
  for (let index = 0; index < ids.length; index += 1) {
    const candidate = ids[index];
    const output = processingResults[index];
    candidate.status = 'candidate-static';
    candidate.meaningRu = ({ one: 'один', two: 'два', four: 'четыре', five: 'пять', six: 'шесть', seven: 'семь', eight: 'восемь', nine: 'девять', ten: 'десять' })[candidate.lemma];
    candidate.visualBrief = `Exactly ${candidate.count} identical red apples`;
    candidate.creationMethod = 'programmatic';
    candidate.master = output.master;
    candidate.reviewWebp = {
      path: `assets/batches/B13/v1/review-webp/${candidate.id}.webp`,
      width: 512,
      height: 512,
      format: 'webp',
      colorSpace: 'sRGB',
      bytes: output.webp.bytes,
      sha256: output.webp.sha256,
      quality: 0.82,
      inPublic: false,
    };
    candidate.background = output.background;
    candidate.webpBackground = output.webpBackground;
  }

  const manifest = {
    schemaVersion: 1,
    batchId: 'B13',
    batchName: 'numbers',
    revision: '1',
    status: 'candidate-review-pending',
    generatedOn: new Date().toISOString().slice(0, 10),
    styleVersion: 'Visual Style v1',
    generator: {
      tool: 'Node.js canvas composition + scripts/prepare-batch-image.mjs',
      version: `Node.js ${process.version}; Playwright ${playwrightVersion}; Chromium ${browserVersion}`,
      model: null,
      mode: 'programmatic',
      generatedOn: new Date().toISOString().slice(0, 10),
    },
    styleReferences: [
      {
        id: 'ew-0133',
        path: 'app/public/assets/vocabulary/ew-0133.webp',
        sha256: sha256(referenceWebpBytes),
        role: 'утверждённый статический пилот числительных; исходный мастер используется только как неизменённый apple motif',
      },
    ],
    processing: {
      source: 'Программная композиция: один crop центрального яблока из утверждённого мастера ew-0133, повторённый точное число раз; все исходные композиции сохранены отдельно.',
      master: 'scripts/prepare-batch-image.mjs; Chromium sRGB canvas; фоновая нормализация flood-fill до #F7F8FA; 1024×1024 RGB PNG.',
      webp: '512×512 static opaque WebP, q0.82; метаданные удалены; декодирование и фон проверены в Chromium.',
      outputDirectory: 'Исходники, мастера, WebP и QA B13 находятся в assets/batches/B13/v1, вне app/public; production manifest не менялся.',
    },
    independentReview: {
      status: 'pending',
      reviewer: 'ChatGPT',
      reviewedHead: null,
      reviewDocument: null,
      reviewedAt: null,
      candidates: [],
      reviewPackage: 'docs/content/B13_REVIEW.md',
    },
    staticOwnerDecision: {
      status: 'pending',
      reviewer: null,
      approvedAt: null,
      approvedHead: null,
      decisionDocument: null,
      approvedCandidateCount: 0,
      candidates: [],
    },
    summary: {
      candidateCount: ids.length,
      independentReview: 'pending',
      productionApproved: 132,
      productionPlanned: 18,
      newlyApproved: 0,
      previousApprovedUnchanged: 132,
      ownerApprovalRequired: true,
      ownerApprovalStatus: 'pending',
      importStatus: 'not-imported',
      animationCandidates: 0,
    },
    qa: {
      preparationResults: 'assets/batches/B13/v1/qa/preparation-results.json',
      staticBrowserResults: 'assets/batches/B13/v1/qa/browser-results.json',
      playwright: playwrightVersion,
      browser: `Chromium ${browserVersion}`,
      viewportCssPx: 160,
      devicePixelRatios: [2, 3, 4],
      objectCountVerification: 'assets/batches/B13/v1/qa/object-count-results.json',
      ci: null,
    },
    provenance: 'assets/batches/B13/v1/provenance.json',
    candidates: ids.map((candidate) => ({
      id: candidate.id,
      lemma: candidate.lemma,
      meaningRu: candidate.meaningRu,
      visualBrief: candidate.visualBrief,
      status: candidate.status,
      creationMethod: candidate.creationMethod,
      prompt: `Генеративный промпт не использовался. Программно разложить ровно ${candidate.count} неизменённых копий утверждённого мотива ew-0133 по рядам ${candidate.rows.join('+')}.`,
      provenance: {
        outputId: `B13-${candidate.id}-programmatic-composition`,
        authoringMethod: 'Node.js + Playwright Chromium Canvas; программная композиция без генеративной модели.',
        promptSource: 'docs/content/B13_NUMBERS.md',
        referenceId: 'ew-0133',
        referencePath: 'assets/pilot/v1/master/ew-0133.png',
        referenceSha256: sha256(referenceMasterBytes),
      },
      assets: {
        source: candidate.source,
        master: candidate.master,
        reviewWebp: candidate.reviewWebp,
      },
      background: candidate.background,
      webpBackground: candidate.webpBackground,
      layout: candidate.layout,
    })),
  };
  const provenance = {
    schemaVersion: 1,
    batchId: 'B13',
    revision: '1',
    creationMethod: 'programmatic',
    generator: manifest.generator,
    reference: {
      id: 'ew-0133',
      approvedMasterPath: 'assets/pilot/v1/master/ew-0133.png',
      approvedMasterSha256: sha256(referenceMasterBytes),
      productionStaticPath: 'app/public/assets/vocabulary/ew-0133.webp',
      productionStaticSha256: sha256(referenceWebpBytes),
      productionAnimationPath: 'app/public/assets/animations/ew-0133-three.svg',
      productionAnimationSha256: 'b4e2e4aa74302ab995acffdd50167366b2ac1de2b4a86a8dde12889c14631a77',
    },
    composition,
    animation: {
      created: false,
      existingApprovedPilotPreserved: 'ew-0133 static WebP and SVG animation are immutable during this task.',
      recommendationDocument: 'docs/content/B13_ANIMATION_ASSESSMENT.md',
    },
    candidates: ids.map((candidate) => ({
      id: candidate.id,
      lemma: candidate.lemma,
      number: candidate.count,
      sourcePath: candidate.source.path,
      sourceSha256: candidate.source.sha256,
      referenceCrop: composition.appleCropFromApprovedThreeMaster,
      layout: candidate.layout,
      prompt: null,
      promptNote: 'Промпт генерации не использовался; изображение собрано программно из утверждённого мотива по правилам категории чисел.',
      masterPath: candidate.master.path,
      masterSha256: candidate.master.sha256,
      reviewWebpPath: candidate.reviewWebp.path,
      reviewWebpSha256: candidate.reviewWebp.sha256,
    })),
  };
  const preparationResults = {
    schemaVersion: 1,
    batchId: 'B13',
    generatedAt: new Date().toISOString(),
    processing: manifest.processing,
    candidateCount: processingResults.length,
    candidates: processingResults,
  };
  mkdirSync(resolve(batchRoot, 'qa'), { recursive: true });
  writeFileSync(resolve(batchRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
  writeFileSync(resolve(batchRoot, 'provenance.json'), `${JSON.stringify(provenance, null, 2)}\n`, { flag: 'wx' });
  writeFileSync(resolve(batchRoot, 'qa/preparation-results.json'), `${JSON.stringify(preparationResults, null, 2)}\n`, { flag: 'wx' });
  const checksumLines = [];
  for (const candidate of ids) {
    for (const path of [candidate.source.path, candidate.master.path, candidate.reviewWebp.path]) {
      checksumLines.push(`${sha256(readFileSync(resolve(root, path)))}  ${path}`);
    }
  }
  checksumLines.push(`${sha256(readFileSync(resolve(batchRoot, 'provenance.json')))}  assets/batches/B13/v1/provenance.json`);
  writeFileSync(resolve(batchRoot, 'SHA256SUMS'), `${checksumLines.join('\n')}\n`, { flag: 'wx' });
  console.log(JSON.stringify({ batch: 'B13', candidates: ids.length, production: '132 approved / 18 planned', importStatus: 'not-imported', preparation: processingResults.map(({ id, webp }) => ({ id, sha256: webp.sha256, bytes: webp.bytes })) }, null, 2));
}

main().catch((error) => {
  console.error(`Подготовка B13 остановлена: ${error.message}`);
  process.exitCode = 1;
});
