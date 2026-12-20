import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveGeneratedEntryStatus } from './animation-pilot-v2-status.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const hashFile = (path) => sha256(readFileSync(resolve(root, path)));

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

const catalog = new Map(readJson('data/content/starter-v1.json').entries.map((entry) => [entry.id, entry]));
const staticManifest = readJson('data/content/assets-v1.json');
const production = new Map(staticManifest.assets
  .filter((asset) => asset.status === 'approved').map((asset) => [asset.id, asset]));
const approvedStaticCount = staticManifest.assets.filter((asset) => asset.status === 'approved').length;
const plannedCount = staticManifest.assets.filter((asset) => asset.status === 'planned').length;
const build = readJson('assets/animation-pilot/v2/asset-build.json').entries;
const configDoc = readJson('assets/animation-pilot/v2/scene-config.json');
const configs = new Map(configDoc.scenes.map((scene) => [scene.id, scene]));
const prompts = readJson('assets/animation-pilot/v2/generation-prompts.json').attempts;
const previousManifest = readJson('assets/animation-pilot/v2/manifest.json');
const previousEntries = new Map(previousManifest.entries.map((entry) => [entry.id, entry]));
const pilotIds = ['ew-0040', 'ew-0042', 'ew-0074', 'ew-0087', 'ew-0089', 'ew-0093', 'ew-0119', 'ew-0133', 'ew-0149'];
const statusById = new Map([
  ['ew-0040', 'candidate-animation'],
  ['ew-0042', 'rejected-static-only'],
  ['ew-0074', 'candidate-animation'],
  ['ew-0087', 'static-only'],
  ['ew-0089', 'candidate-animation'],
  ['ew-0093', 'candidate-animation'],
  ['ew-0119', 'candidate-static-only'],
  ['ew-0133', 'candidate-animation'],
  ['ew-0149', 'candidate-animation'],
]);
const decisions = {
  'ew-0040': 'Постер утверждён и не изменён; короткий проход второй стрелки по пяти равномерным шагам. Только dev-кандидат.',
  'ew-0042': 'Оставить утверждённый статический постер. Геометрия неверного overlay v1 подтверждена Review; динамика отклонена.',
  'ew-0074': 'Кандидат с завершённой передачей книги, четырьмя фазами и двумя сравниваемыми способами воспроизведения.',
  'ew-0087': 'Статический утверждённый постер уже показывает стакан у рта; сцена без подходящего движения руки не добавляется.',
  'ew-0089': 'Кандидат: четыре различимых фазы ходьбы; цикл замыкается в близкой походке.',
  'ew-0093': 'Кандидат изменения состояния: та же дверь из закрытого положения открывается и остаётся открытой.',
  'ew-0119': 'Статический кандидат. Во всех исходных кадрах стакан уже полный; слабая рябь не усиливает значение full.',
  'ew-0133': 'Постер утверждён и не изменён; последовательные мягкие контуры охватывают целые яблоки по точным bounding boxes.',
  'ew-0149': 'Кандидат: исходный сгенерированный красный мяч перемещается относительно неподвижной платформы; второй storyboard отклонён из-за подмены мяча яблоком.',
};

function resource(record, extra = {}) {
  return { path: record.path, sha256: record.sha256, bytes: record.bytes,
    width: record.width, height: record.height, ...extra };
}

function buildEntry(id) {
  const word = catalog.get(id);
  const config = configs.get(id);
  const generatedStatus = statusById.get(id);
  if (!word || !config || !generatedStatus) throw new Error(`${id}: missing canonical catalog/config/status`);
  const previousEntry = previousEntries.get(id);
  const resolvedStatus = resolveGeneratedEntryStatus(previousEntry, {
    status: generatedStatus,
    reason: decisions[id],
  });
  if (resolvedStatus.preservePrevious) return structuredClone(previousEntry);
  const { status, reason } = resolvedStatus;
  const approved = production.get(id);
  const generated = build[id];
  let poster;
  if (approved) {
    const posterPath = `app/public/${approved.path}`;
    const posterSourcePath = config.sourceArtworkPath ?? posterPath;
    poster = { authority: 'approved-production', path: posterPath, sha256: approved.sha256,
      bytes: readFileSync(resolve(root, posterPath)).length,
      width: approved.width, height: approved.height, sourceArtworkPath: posterSourcePath,
      sourceArtworkSha256: hashFile(posterSourcePath), revision: 'approved-static-v1' };
  } else if (generated?.poster) {
    poster = { authority: 'generated-candidate', ...resource(generated.poster),
      sourceArtworkPath: config.sourceArtworkPath, sourceArtworkSha256: hashFile(config.sourceArtworkPath),
      revision: config.revision };
  } else poster = null;

  const attempts = prompts.filter((attempt) => attempt.id === id).map((attempt) => {
    const path = attempt.sourcePath;
    return { attempt: attempt.attempt, artifactId: attempt.artifact, sourcePath: path,
      sourceSha256: hashFile(path), promptSha256: sha256(Buffer.from(attempt.prompt)),
      references: attempt.references,
      prompt: attempt.prompt };
  });

  let prototypes = null;
  if (status === 'candidate-animation') {
    const rasterRecords = Array.isArray(generated?.animated) ? generated.animated : [generated?.animated].filter(Boolean);
    const raster = rasterRecords.map((record) => {
      const sequence = config.frameDurationsMs;
      return resource(record, { kind: 'animated-webp', format: 'image/webp',
        frameCount: record.frameCount, frameDurationsMs: sequence,
        durationMs: sequence.reduce((sum, value) => sum + value, 0),
        transitionDurationMs: config.transitionDurationMs, terminalHoldMs: config.terminalHoldMs ?? 0,
        loopCount: config.loopCount, quality: 0.82, encoder: 'Pillow 12.1.1 / libwebp 1.5.0, method 4' });
    });
    const frameSources = generated?.frames ?? [];
    const sprite = generated?.sprite ? resource(generated.sprite, {
      kind: 'css-frame-sprite-v1', format: 'image/webp', frameCount: frameSources.length,
      frameDurationsMs: config.frameDurationsMs, loopCount: config.loopCount,
      frameSources: frameSources.map(({ path, sha256: digest, bytes, width, height }) => ({ path, sha256: digest, bytes, width, height })),
      encoder: 'Pillow 12.1.1 / libwebp 1.5.0, method 4',
    }) : null;
    const composition = config.kind === 'trusted-svg-overlay-v2' ? {
      kind: 'trusted-svg-scene-v2', sceneId: config.sceneId, revision: config.revision,
      configPath: 'assets/animation-pilot/v2/scene-config.json',
      configSha256: sha256(Buffer.from(stableStringify(config))),
      rendererPath: 'assets/animation-pilot/v2/preview/scenes.js',
      rendererSha256: hashFile('assets/animation-pilot/v2/preview/scenes.js'),
    } : null;
    prototypes = { sceneId: config.sceneId, revision: config.revision, raster, sprite, composition,
      sourceFrames: frameSources.map(({ path, sha256: digest, bytes, width, height }) => ({ path, sha256: digest, bytes, width, height })) };
  }

  return { id, lemma: word.lemma, meaningRu: word.meaning.ru, status, reason,
    poster, sceneId: config.sceneId, sceneRevision: config.revision, sceneConfigSha256: sha256(Buffer.from(stableStringify(config))),
    sceneConfigPath: 'assets/animation-pilot/v2/scene-config.json', sourceArtworkPath: config.sourceArtworkPath ?? null,
    sourceArtworkSha256: config.sourceArtworkPath ? hashFile(config.sourceArtworkPath) : null,
    attempts, prototypes };
}

const manifest = {
  schemaVersion: 2,
  task: 'Task 002C-A',
  revision: 'v2',
  generatedAt: '2026-12-17T00:00:00Z',
  lifecycle: 'Только dev; не утверждено для production; все кандидаты вне app/public.',
  baseline: { approvedStaticCount, plannedCount, pilotRosterCount: pilotIds.length,
    staticManifestSha256: hashFile('data/content/assets-v1.json'),
    approvedStaticResourcesUnchanged: true },
  budgets: { maxSingleRasterBytes: 500000, maxStoredAlternativesPerIdBytes: 700000,
    maxUniquePilotResources: 32, maxTotalPilotRasterBytes: 5000000 },
  playback: { autoplayDelayMs: 400, hiddenPagePolicy: 'no-fetch-and-no-resume',
    reducedMotionPolicy: 'poster-only', oneShotStatePolicy: 'retain-final-frame-until-stop-or-card-change',
    userStopPolicy: 'do-not-autoplay-until-user-action' },
  entries: pilotIds.map(buildEntry),
};

const output = resolve(root, 'assets/animation-pilot/v2/manifest.json');
writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ file: 'assets/animation-pilot/v2/manifest.json', entries: manifest.entries.length,
  animatedRasterVariants: manifest.entries.reduce((sum, entry) => sum + (entry.prototypes?.raster.length ?? 0), 0) }, null, 2));
