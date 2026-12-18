import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const animationDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(animationDir, '..');
const rootDir = resolve(batchDir, '../../../..');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const staticManifestBytes = readFileSync(resolve(rootDir, 'data/content/assets-v1.json'));
const staticManifest = JSON.parse(staticManifestBytes.toString('utf8'));
const staticCandidateManifestBytes = readFileSync(resolve(batchDir, 'manifest.json'));
const staticCandidateManifest = JSON.parse(staticCandidateManifestBytes.toString('utf8'));
const staticResults = JSON.parse(readFileSync(resolve(batchDir, 'qa/preparation-results.json'), 'utf8'));
const motionResults = JSON.parse(readFileSync(resolve(batchDir, 'qa/motion-results.json'), 'utf8'));
const reviewDecisionPath = resolve(animationDir, 'review-decision.json');
const reviewDecision = existsSync(reviewDecisionPath)
  ? JSON.parse(readFileSync(reviewDecisionPath, 'utf8'))
  : { status: 'pending' };
const configPath = 'assets/batches/B11/v1/animation/scene-config.json';
const configBytes = readFileSync(resolve(rootDir, configPath));
const config = JSON.parse(configBytes.toString('utf8'));
const staticById = new Map(staticCandidateManifest.candidates.map((entry) => [entry.id, entry]));
const resultById = new Map(staticResults.candidates.map((entry) => [entry.id, entry]));
const scenes = motionResults.scenes;

if (staticManifest.assets.filter((asset) => asset.status === 'approved').length !== 119
    || staticManifest.assets.filter((asset) => asset.status === 'planned').length !== 31) {
  throw new Error('B11 animation candidates require the unchanged B10 production baseline (119 approved / 31 planned)');
}

const entries = scenes.map((scene) => {
  const candidate = staticById.get(scene.candidateId);
  const result = resultById.get(scene.candidateId);
  if (!candidate || !result) throw new Error(`${scene.candidateId}: static poster candidate is missing`);
  return {
    id: scene.candidateId,
    lemma: candidate.lemma,
    meaningRu: candidate.meaningRu,
    status: 'candidate-animation',
    reason: `${scene.motion} Статический poster SHA фиксирован в этом manifest; import и runtime wiring отсутствуют.`,
    poster: {
      authority: 'generated-candidate',
      path: candidate.webp.output,
      sha256: candidate.webp.sha256,
      bytes: candidate.webp.bytes,
      width: 512,
      height: 512,
      sourceArtworkPath: candidate.master.path,
      sourceArtworkSha256: candidate.master.sha256,
      revision: 'B11-v1-candidate',
    },
    sceneId: scene.sceneId,
    sceneRevision: '1.0.0',
    sceneConfigSha256: sha256(configBytes),
    sceneConfigPath: configPath,
    sourceArtworkPath: candidate.master.path,
    sourceArtworkSha256: candidate.master.sha256,
    attempts: [],
    prototypes: {
      sceneId: scene.sceneId,
      revision: '1.0.0',
      raster: scene.raster,
      sprite: null,
      composition: null,
      sourceFrames: scene.sourceFrames,
    },
  };
});

if (reviewDecision.status === 'accepted') {
  if (reviewDecision.entries.length !== entries.length
    || reviewDecision.entries.some((decision, index) => decision.id !== entries[index].id
      || decision.decision !== 'ACCEPT'
      || decision.posterSha256 !== entries[index].poster.sha256
      || decision.sceneConfigSha256 !== entries[index].sceneConfigSha256
      || JSON.stringify(decision.rasterSha256s) !== JSON.stringify(entries[index].prototypes.raster.map(({ sha256 }) => sha256)))) {
    throw new Error('motion review decisions do not bind the exact B11 poster, scene, and raster candidates');
  }
}

const productionCounts = {
  approvedStaticCount: staticManifest.assets.filter((asset) => asset.status === 'approved').length,
  plannedCount: staticManifest.assets.filter((asset) => asset.status === 'planned').length,
  pilotRosterCount: 9,
  staticManifestSha256: sha256(staticManifestBytes),
  staticCandidateManifestSha256: sha256(staticCandidateManifestBytes),
  approvedStaticResourcesUnchanged: true,
};

const manifest = {
  schemaVersion: 1,
  task: 'Task 002B-B11',
  revision: 'v1',
  generatedAt: motionResults.generatedAt,
  lifecycle: 'Development-only animation candidates; not imported or integrated with application runtime.',
  baseline: productionCounts,
  quality: {
    webpQuality: 0.82,
    sizesPx: [512, 768, 1024],
    sourceMasterPx: 1024,
    generatedByUpscaling: false,
    encoder: `Pillow ${motionResults.pillowVersion} / libwebp ${motionResults.libwebpVersion}, method 4`,
    maxSingleRasterBytes: 500000,
  },
  playback: {
    posterFirst: true,
    autoplayDelayMs: 400,
    frameDurationsMs: [400, 500, 600, 1400],
    transitionDurationMs: 1500,
    terminalHoldMs: 1400,
    loopCount: 1,
    reducedMotionPolicy: 'poster-only; no automatic resume',
    hiddenOrInactivePolicy: 'stop; no automatic resume',
    stopPolicy: 'return to the static poster',
    replayPolicy: 'user action only',
    quizPolicy: 'poster until answer reveal',
    maxConcurrentScenes: 1,
  },
  staticGate: {
    status: staticCandidateManifest.independentReview.status === 'accepted'
      ? 'pending-owner-SHA-approval'
      : 'pending-independent-review-and-owner-SHA-approval',
    imported: false,
  },
  motionGate: {
    status: reviewDecision.status === 'accepted' ? 'accepted' : 'pending-independent-ChatGPT-review',
    delegatedScope: 'docs/content/ANIMATION_OWNER_DECISION.md',
    imported: false,
    productionRuntimeIntegrated: false,
    ...(reviewDecision.status === 'accepted' ? {
      reviewer: reviewDecision.reviewer,
      reviewedHead: reviewDecision.reviewedHead,
      reviewDocument: reviewDecision.reviewDocument,
    } : {}),
  },
  entries,
};

const outputPath = resolve(animationDir, 'manifest.json');
writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({
  path: 'assets/batches/B11/v1/animation/manifest.json',
  productionStaticManifestSha256: productionCounts.staticManifestSha256,
  entries: entries.map((entry) => ({
    id: entry.id,
    posterSha256: entry.poster.sha256,
    variants: entry.prototypes.raster.map(({ width, bytes, sha256 }) => ({ width, bytes, sha256 })),
  })),
}, null, 2));
