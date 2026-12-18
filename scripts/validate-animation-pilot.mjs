import Ajv2020 from 'ajv/dist/2020.js';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectAnimatedWebp } from './animation-webp.mjs';
import { geometry } from '../assets/animation-pilot/v2/preview/scenes.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addFormat('date-time', { type: 'string', validate: (value) => /T.*(?:Z|[+-][0-9]{2}:[0-9]{2})$/.test(value) && !Number.isNaN(Date.parse(value)) });
const validateShapes = new Map([1, 2].map((version) => {
  const schema = JSON.parse(readFileSync(resolve(root, `assets/animation-pilot/v${version}/manifest.schema.json`), 'utf8'));
  return [version, ajv.compile(schema)];
}));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function loadJson(repoRoot, path) {
  return JSON.parse(readFileSync(resolve(repoRoot, path), 'utf8'));
}

function safeFile(repoRoot, path, description, errors) {
  if (typeof path !== 'string' || !path || path.includes('..') || path.startsWith('app/public/')) {
    errors.push(`${description}: unsafe or production path`);
    return null;
  }
  const absolute = resolve(repoRoot, path);
  const relativePath = relative(resolve(repoRoot), absolute);
  if (relativePath.startsWith(`..${sep}`) || relativePath === '..' || !existsSync(absolute)) {
    errors.push(`${description}: file is missing or escapes repository (${path})`);
    return null;
  }
  return readFileSync(absolute);
}

export function validateAnimationPilotManifest(manifest, repoRoot = root) {
  const errors = [];
  const validateShape = validateShapes.get(manifest?.schemaVersion);
  if (!validateShape) {
    errors.push(`unsupported animation-pilot schemaVersion: ${manifest?.schemaVersion}`);
    return errors;
  }
  if (!validateShape(manifest)) {
    errors.push(...validateShape.errors.map((error) => `${error.instancePath || '/'} ${error.message}`));
    return errors;
  }
  if (manifest.schemaVersion === 2) return validateV2AfterShape(manifest, repoRoot, errors);
  return validateV1AfterShape(manifest, repoRoot, errors);
}

function validateV1AfterShape(manifest, repoRoot, errors) {
  const assets = JSON.parse(readFileSync(resolve(repoRoot, 'data/content/assets-v1.json'), 'utf8'));
  const catalog = new Map(loadJson(repoRoot, 'data/content/starter-v1.json').entries.map((word) => [word.id, word]));
  const approvedById = new Map(assets.assets.filter((asset) => asset.status === 'approved').map((asset) => [asset.id, asset]));
  const benchmark = JSON.parse(readFileSync(resolve(repoRoot, 'assets/animation-pilot/v1/benchmark.json'), 'utf8'));
  const decodeQa = JSON.parse(readFileSync(resolve(repoRoot, 'assets/animation-pilot/v1/animated-webp-decode-qa.json'), 'utf8'));
  const ids = new Set();
  const expectedStatuses = new Map([
    ['ew-0040', 'animated'], ['ew-0042', 'animated'], ['ew-0074', 'static-only'],
    ['ew-0087', 'static-only'], ['ew-0089', 'missing-artwork'], ['ew-0093', 'missing-artwork'],
    ['ew-0119', 'missing-artwork'], ['ew-0133', 'animated'], ['ew-0149', 'missing-artwork'],
  ]);
  const expectedIds = new Set(expectedStatuses.keys());
  const expectedSceneById = new Map([['ew-0040', 'clock'], ['ew-0042', 'eye'], ['ew-0133', 'three']]);
  const benchmarkByVariant = new Map(benchmark.animatedVariants.map((variant) => [`${variant.id}-${variant.size}`, variant]));
  const decodeByVariant = new Map(decodeQa.results.map((result) => [`${result.id}-${result.size}`, result]));
  if (manifest.entries.length !== expectedIds.size) errors.push(`expected ${expectedIds.size} pilot entries`);

  for (const entry of manifest.entries) {
    if (ids.has(entry.id)) errors.push(`${entry.id}: duplicate pilot ID`);
    ids.add(entry.id);
    if (!expectedIds.has(entry.id)) errors.push(`${entry.id}: ID is outside the approved pilot roster`);
    if (expectedStatuses.get(entry.id) !== entry.status) errors.push(`${entry.id}: pilot status differs from recorded generation/approval outcome`);
    const word = catalog.get(entry.id);
    if (!word || entry.lemma !== word.lemma || entry.meaningRu !== word.meaning.ru) errors.push(`${entry.id}: lemma or Russian meaning differs from the source catalog`);
    const approved = approvedById.get(entry.id);
    if (entry.poster) {
      if (!approved) errors.push(`${entry.id}: poster is not an approved production asset`);
      else {
        if (entry.poster.path !== approved.path) errors.push(`${entry.id}: poster path differs from production manifest`);
        if (entry.poster.sha256 !== approved.sha256) errors.push(`${entry.id}: poster SHA differs from production manifest`);
        const posterPath = resolve(repoRoot, 'app/public', entry.poster.path);
        if (!posterPath.startsWith(resolve(repoRoot, 'app/public') + sep)) errors.push(`${entry.id}: poster escapes app/public`);
        else {
          try {
            if (sha256(readFileSync(posterPath)) !== approved.sha256) errors.push(`${entry.id}: approved poster file SHA does not match`);
          } catch {
            errors.push(`${entry.id}: approved poster file is missing`);
          }
        }
      }
    } else if (approved && entry.status !== 'missing-artwork') {
      // The v1 pilot records whether artwork existed when it was prepared. A later B09 import does not rewrite that historical outcome.
      errors.push(`${entry.id}: approved ID cannot have a null poster`);
    }

    if (entry.status === 'animated') {
      if (!approved) errors.push(`${entry.id}: animated prototype requires an approved poster`);
      if (!entry.prototypes) continue;
      const variantSizes = new Set();
      for (const variant of entry.prototypes.raster) {
        if (!variant.path.startsWith('assets/animation-pilot/v1/benchmark/animated/')) errors.push(`${entry.id}: animation must remain in the dev-only pilot directory`);
        if (variant.path.includes('..') || variant.path.startsWith('app/public/')) errors.push(`${entry.id}: unsafe or production animation path`);
        if (!variant.path.startsWith(`assets/animation-pilot/v1/benchmark/animated/${entry.id}-${variant.width}-`)) errors.push(`${entry.id}: raster path or filename is bound to a different pilot ID or size`);
        if (variant.width !== variant.height) errors.push(`${entry.id}: animation must be square`);
        variantSizes.add(variant.width);
        const variantPath = resolve(repoRoot, variant.path);
        const relativePath = relative(resolve(repoRoot), variantPath);
        if (relativePath.startsWith(`..${sep}`) || relativePath === '..') {
          errors.push(`${entry.id}: animation path escapes repository`);
          continue;
        }
        try {
          const bytes = readFileSync(variantPath);
          if (bytes.length !== variant.bytes) errors.push(`${entry.id} ${variant.width}px: payload byte count mismatch`);
          if (sha256(bytes) !== variant.sha256) errors.push(`${entry.id} ${variant.width}px: animation SHA mismatch or corrupt file`);
          if (bytes.subarray(0, 4).toString('ascii') !== 'RIFF' || bytes.subarray(8, 12).toString('ascii') !== 'WEBP') errors.push(`${entry.id} ${variant.width}px: file is not WebP`);
          const parsed = inspectAnimatedWebp(bytes);
          if (parsed.width !== variant.width || parsed.height !== variant.height) errors.push(`${entry.id} ${variant.width}px: dimensions differ from manifest`);
          if (parsed.frameCount !== variant.frameCount || parsed.durationMs !== variant.durationMs || parsed.loopCount !== 0) errors.push(`${entry.id} ${variant.width}px: frame count, duration or loop differs from manifest`);
          if (parsed.durationMs > 5000) errors.push(`${entry.id} ${variant.width}px: animation cycle exceeds 5000 ms`);
          const measured = benchmarkByVariant.get(`${entry.id}-${variant.width}`);
          if (!measured || measured.path !== variant.path || measured.sha256 !== variant.sha256 || measured.bytes !== variant.bytes
              || measured.frameCount !== parsed.frameCount || measured.durationMs !== parsed.durationMs) errors.push(`${entry.id} ${variant.width}px: benchmark record differs from the manifest or decoded file`);
          const playback = decodeByVariant.get(`${entry.id}-${variant.width}`);
          if (!playback || !playback.stablePauseSamples || playback.uniqueActiveSamples < 3
              || playback.sha256 !== variant.sha256) errors.push(`${entry.id} ${variant.width}px: playback QA evidence differs from the selected animation`);
        } catch (error) {
          errors.push(`${entry.id} ${variant.width}px: ${error.message}`);
        }
      }
      if (variantSizes.size !== 3 || ![512, 768, 1024].every((size) => variantSizes.has(size))) errors.push(`${entry.id}: expected 512/768/1024 resolution variants`);
      const composition = entry.prototypes.composition;
      const sceneBytes = readFileSync(resolve(repoRoot, composition.sourcePath));
      if (sha256(sceneBytes) !== composition.sourceSha256) errors.push(`${entry.id}: trusted composition source SHA mismatch`);
      if (!['clock', 'eye', 'three'].includes(composition.scene)) errors.push(`${entry.id}: unsupported composition type`);
      if (composition.scene !== expectedSceneById.get(entry.id)) errors.push(`${entry.id}: scene ID is not the canonical scene for this catalog ID`);
    }
  }
  for (const id of expectedIds) if (!ids.has(id)) errors.push(`${id}: required pilot ID is missing`);

  if (benchmark.staticVariants.length !== 20) errors.push('benchmark: expected 20 static quality/resolution samples');
  for (const variant of benchmark.staticVariants) {
    const variantPath = resolve(repoRoot, variant.path);
    try {
      const bytes = readFileSync(variantPath);
      if (bytes.length !== variant.bytes || sha256(bytes) !== variant.sha256) errors.push(`${variant.id} static ${variant.size}px q${Math.round(variant.quality * 100)}: source file size or SHA mismatch`);
    } catch {
      errors.push(`${variant.id} static ${variant.size}px q${Math.round(variant.quality * 100)}: benchmark file is missing`);
    }
  }
  for (const variant of benchmark.animatedVariants) {
    if (variant.size === 512) {
      if (variant.sourceFrames.length !== 12 || !variant.sourcePosterFrame) errors.push(`${variant.id}: 512px PNG source frame set is incomplete`);
      for (const source of [...variant.sourceFrames, ...(variant.sourcePosterFrame ? [variant.sourcePosterFrame] : [])]) {
        if (!source.path.startsWith('assets/animation-pilot/v1/benchmark/frames/')) errors.push(`${variant.id}: source frame path is outside the pilot directory`);
        try {
          const bytes = readFileSync(resolve(repoRoot, source.path));
          if (bytes.length !== source.bytes || sha256(bytes) !== source.sha256) errors.push(`${variant.id}: source frame bytes or SHA mismatch (${source.path})`);
        } catch {
          errors.push(`${variant.id}: source frame is missing (${source.path})`);
        }
      }
    } else if (variant.sourceFrames.length || variant.sourcePosterFrame) errors.push(`${variant.id} ${variant.size}px: transient PNG frames should not be retained`);
  }
  if (decodeQa.results.length !== 9 || decodeQa.results.some((result) => !result.stablePauseSamples || result.uniqueActiveSamples < 3)) errors.push('browser playback QA did not confirm changing active frames and a stable pause for all nine variants');
  const decodeQaKeys = new Set(decodeQa.results.map((result) => `${result.id}-${result.size}`));
  if (benchmark.animatedVariants.some((variant) => !decodeQaKeys.has(`${variant.id}-${variant.size}`))) errors.push('browser playback QA is missing one or more animated variants');
  return errors;
}

function verifyResource(resource, expectedPath, description, repoRoot, errors, { allowApproved = false } = {}) {
  if (!resource || (expectedPath && resource.path !== expectedPath)) {
    errors.push(`${description}: path does not match the canonical resource`);
    return null;
  }
  const bytes = allowApproved
    ? (() => {
      const absolute = resolve(repoRoot, resource.path);
      const relativePath = relative(resolve(repoRoot), absolute);
      if (!relativePath.startsWith(`app${sep}public${sep}`) || !existsSync(absolute)) {
        errors.push(`${description}: approved file is missing or outside app/public`);
        return null;
      }
      return readFileSync(absolute);
    })()
    : safeFile(repoRoot, resource.path, description, errors);
  if (!bytes) return null;
  if (bytes.length !== resource.bytes) errors.push(`${description}: byte count differs from manifest`);
  if (sha256(bytes) !== resource.sha256) errors.push(`${description}: SHA-256 differs from manifest`);
  return bytes;
}

function validateV2AfterShape(manifest, repoRoot, errors) {
  const catalogDoc = loadJson(repoRoot, 'data/content/starter-v1.json');
  const staticManifest = loadJson(repoRoot, 'data/content/assets-v1.json');
  const sceneDoc = loadJson(repoRoot, 'assets/animation-pilot/v2/scene-config.json');
  const promptDoc = loadJson(repoRoot, 'assets/animation-pilot/v2/generation-prompts.json');
  const buildDoc = loadJson(repoRoot, 'assets/animation-pilot/v2/asset-build.json');
  const catalog = new Map(catalogDoc.entries.map((word) => [word.id, word]));
  const approvedById = new Map(staticManifest.assets.filter((asset) => asset.status === 'approved').map((asset) => [asset.id, asset]));
  const configById = new Map(sceneDoc.scenes.map((scene) => [scene.id, scene]));
  const buildById = buildDoc.entries;
  const promptsById = new Map();
  for (const attempt of promptDoc.attempts) {
    const list = promptsById.get(attempt.id) ?? [];
    list.push(attempt);
    promptsById.set(attempt.id, list);
  }
  const expectedStatuses = new Map([
    ['ew-0040', 'candidate-animation'], ['ew-0042', 'rejected-static-only'],
    ['ew-0074', 'superseded-candidate'], ['ew-0087', 'static-only'],
    ['ew-0089', 'superseded-candidate'], ['ew-0093', 'superseded-candidate'],
    ['ew-0119', 'superseded-static-candidate'], ['ew-0133', 'candidate-animation'],
    ['ew-0149', 'candidate-animation'],
  ]);
  const expectedRasterSizes = new Map([
    ['ew-0040', [512, 768, 1024]], ['ew-0133', [512, 768, 1024]],
    ['ew-0074', [512]], ['ew-0089', [512]], ['ew-0093', [512]], ['ew-0149', [512]],
  ]);
  const expectedSpriteIds = new Set(['ew-0074', 'ew-0089', 'ew-0093', 'ew-0149']);
  const benchmark = loadJson(repoRoot, 'assets/animation-pilot/v2/benchmark.json');
  const decodeQa = loadJson(repoRoot, 'assets/animation-pilot/v2/decode-qa.json');
  const ids = new Set();
  const resourcePaths = new Set();
  const resourceBytes = new Map();
  const perIdAlternativeBytes = new Map();
  const expectedBaselineSha = sha256(readFileSync(resolve(repoRoot, 'data/content/assets-v1.json')));
  const approvedCount = staticManifest.assets.filter((asset) => asset.status === 'approved').length;
  const plannedCount = staticManifest.assets.filter((asset) => asset.status === 'planned').length;
  if (manifest.baseline.staticManifestSha256 !== expectedBaselineSha) errors.push('v2 pilot baseline SHA differs from the production static manifest');
  if (manifest.baseline.approvedStaticCount !== approvedCount || manifest.baseline.plannedCount !== plannedCount) errors.push('v2 pilot baseline counts differ from the production static manifest');
  if (sceneDoc.scenes.length !== expectedStatuses.size || configById.size !== sceneDoc.scenes.length) errors.push('canonical scene config has a missing or duplicate pilot ID');
  if (manifest.entries.length !== expectedStatuses.size) errors.push(`expected ${expectedStatuses.size} v2 pilot entries`);

  for (const entry of manifest.entries) {
    if (ids.has(entry.id)) errors.push(`${entry.id}: duplicate v2 pilot ID`);
    ids.add(entry.id);
    if (!expectedStatuses.has(entry.id)) errors.push(`${entry.id}: ID is outside the v2 pilot roster`);
    if (expectedStatuses.get(entry.id) !== entry.status) errors.push(`${entry.id}: status differs from the reviewed v2 decision`);
    const word = catalog.get(entry.id);
    if (!word || entry.lemma !== word.lemma || entry.meaningRu !== word.meaning.ru) errors.push(`${entry.id}: lemma or Russian meaning differs from the source catalog`);
    const config = configById.get(entry.id);
    if (!config || config.id !== entry.id) {
      errors.push(`${entry.id}: canonical scene config is missing or belongs to a different catalog ID`);
      continue;
    }
    const configSha = sha256(Buffer.from(stableStringify(config)));
    if (entry.sceneId !== config.sceneId || entry.sceneRevision !== config.revision
        || entry.sceneConfigPath !== 'assets/animation-pilot/v2/scene-config.json'
        || entry.sceneConfigSha256 !== configSha) errors.push(`${entry.id}: scene identity, revision, or canonical config SHA mismatch`);
    if (entry.sourceArtworkPath !== (config.sourceArtworkPath ?? null)) errors.push(`${entry.id}: source artwork path differs from the scene config`);
    if (entry.sourceArtworkPath) {
      const sourceBytes = safeFile(repoRoot, entry.sourceArtworkPath, `${entry.id} source artwork`, errors);
      if (sourceBytes && sha256(sourceBytes) !== entry.sourceArtworkSha256) errors.push(`${entry.id}: source artwork SHA mismatch`);
    } else if (entry.sourceArtworkSha256 !== null) errors.push(`${entry.id}: null source artwork path must have null SHA`);

    const approved = approvedById.get(entry.id);
    const supersededHistoricalCandidate = ['superseded-candidate', 'superseded-static-candidate'].includes(entry.status);
    if (approved && !supersededHistoricalCandidate) {
      const expectedPath = `app/public/${approved.path}`;
      if (entry.poster?.authority !== 'approved-production') errors.push(`${entry.id}: approved poster authority changed`);
      if (entry.poster?.sha256 !== approved.sha256 || entry.poster?.width !== approved.width || entry.poster?.height !== approved.height) errors.push(`${entry.id}: approved poster differs from the production manifest`);
      const posterBytes = verifyResource(entry.poster, expectedPath, `${entry.id} approved poster`, repoRoot, errors, { allowApproved: true });
      const expectedArtworkPath = config.sourceArtworkPath ?? expectedPath;
      if (entry.poster?.sourceArtworkPath !== expectedArtworkPath) errors.push(`${entry.id}: approved poster source artwork path differs from the canonical artwork`);
      if (expectedArtworkPath.startsWith('app/public/')) {
        if (entry.poster?.sourceArtworkSha256 !== approved.sha256) errors.push(`${entry.id}: approved poster source artwork SHA differs from production`);
      } else {
        const artworkBytes = safeFile(repoRoot, expectedArtworkPath, `${entry.id} approved source artwork`, errors);
        if (artworkBytes && sha256(artworkBytes) !== entry.poster?.sourceArtworkSha256) errors.push(`${entry.id}: approved poster source artwork SHA mismatch`);
      }
      if (posterBytes) {
        resourcePaths.add(entry.poster.path);
        resourceBytes.set(entry.poster.path, entry.poster.bytes);
      }
    } else if (entry.poster?.authority === 'generated-candidate') {
      const generated = buildById[entry.id];
      if (!generated?.poster) errors.push(`${entry.id}: generated poster has no asset-build record`);
      else {
        verifyResource(entry.poster, generated.poster.path, `${entry.id} candidate poster`, repoRoot, errors);
        if (entry.poster.sha256 !== generated.poster.sha256 || entry.poster.sourceArtworkPath !== config.sourceArtworkPath
            || entry.poster.sourceArtworkSha256 !== entry.sourceArtworkSha256) errors.push(`${entry.id}: candidate poster provenance differs from its generated source`);
      }
      resourcePaths.add(entry.poster.path);
      resourceBytes.set(entry.poster.path, entry.poster.bytes);
    } else errors.push(`${entry.id}: poster must be approved static or explicitly marked candidate`);

    const expectedAttempts = promptsById.get(entry.id) ?? [];
    if (entry.attempts.length !== expectedAttempts.length) errors.push(`${entry.id}: generation attempt evidence count differs from the recorded attempts`);
    const observedArtifacts = new Set();
    for (const attempt of entry.attempts) {
      const prompt = expectedAttempts.find((item) => item.attempt === attempt.attempt);
      if (!prompt || attempt.artifactId !== prompt.artifact || attempt.sourcePath !== prompt.sourcePath
          || attempt.prompt !== prompt.prompt || stableStringify(attempt.references) !== stableStringify(prompt.references)) {
        errors.push(`${entry.id}: generation prompt or artifact identity differs from the recorded attempt`);
        continue;
      }
      if (observedArtifacts.has(attempt.artifactId)) errors.push(`${entry.id}: duplicate generation artifact ID`);
      observedArtifacts.add(attempt.artifactId);
      const source = safeFile(repoRoot, attempt.sourcePath, `${entry.id} generation attempt ${attempt.attempt}`, errors);
      if (source && sha256(source) !== attempt.sourceSha256) errors.push(`${entry.id}: generation attempt source SHA mismatch`);
      if (attempt.promptSha256 !== sha256(Buffer.from(prompt.prompt))) errors.push(`${entry.id}: generation prompt SHA mismatch`);
    }

    const build = buildById[entry.id];
    if (build?.source && build.sourceSha256) {
      const source = safeFile(repoRoot, build.source, `${entry.id} recorded storyboard`, errors);
      if (source && sha256(source) !== build.sourceSha256) errors.push(`${entry.id}: asset-build storyboard SHA mismatch`);
    }
    for (const frame of build?.frames ?? []) {
      const bytes = verifyResource(frame, frame.path, `${entry.id} frame source`, repoRoot, errors);
      if (bytes && (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' || frame.width !== 512 || frame.height !== 512)) errors.push(`${entry.id}: frame source is not a 512px PNG`);
    }

    if (entry.status === 'superseded-static-candidate') {
      if (entry.prototypes !== null) errors.push(`${entry.id}: superseded static candidate must not contain animation prototypes`);
      continue;
    }
    if (!['candidate-animation', 'superseded-candidate'].includes(entry.status)) {
      if (entry.prototypes !== null) errors.push(`${entry.id}: static-only decision must not contain animation prototypes`);
      continue;
    }

    const sceneId = config.sceneId;
    if (!entry.prototypes || entry.prototypes.sceneId !== sceneId || entry.prototypes.revision !== config.revision) {
      errors.push(`${entry.id}: prototype is bound to a different scene or revision`);
      continue;
    }
    const expectedSizes = expectedRasterSizes.get(entry.id) ?? [];
    const actualSizes = new Set();
    for (const variant of entry.prototypes.raster) {
      actualSizes.add(variant.width);
      const expectedPath = `assets/animation-pilot/v2/animated/${entry.id}-${variant.width}-q82-${variant.loopCount === 0 ? 'loop' : 'one-shot'}.webp`;
      const bytes = verifyResource(variant, expectedPath, `${entry.id} ${variant.width}px Animated WebP`, repoRoot, errors);
      if (!variant.path.includes(`/${entry.id}-`) || variant.width !== variant.height) errors.push(`${entry.id}: raster filename or dimensions are not bound to this catalog ID`);
      if (variant.bytes > manifest.budgets.maxSingleRasterBytes) errors.push(`${entry.id}: single raster exceeds the payload budget`);
      if (bytes) {
        try {
          const parsed = inspectAnimatedWebp(bytes);
          const expectedDurations = config.frameDurationsMs;
          if (parsed.width !== variant.width || parsed.height !== variant.height || parsed.frameCount !== variant.frameCount
              || parsed.durationMs !== variant.durationMs || parsed.loopCount !== variant.loopCount
              || stableStringify(parsed.durations) !== stableStringify(variant.frameDurationsMs)) errors.push(`${entry.id} ${variant.width}px: decoded WebP frames, durations, loop, or dimensions differ from the manifest`);
          if (variant.durationMs !== expectedDurations.reduce((sum, value) => sum + value, 0)
              || stableStringify(variant.frameDurationsMs) !== stableStringify(expectedDurations)
              || variant.transitionDurationMs !== config.transitionDurationMs
              || variant.terminalHoldMs !== (config.terminalHoldMs ?? 0)
              || variant.loopCount !== config.loopCount) errors.push(`${entry.id} ${variant.width}px: motion timeline differs from the canonical scene config`);
        } catch (error) {
          errors.push(`${entry.id} ${variant.width}px: ${error.message}`);
        }
      }
      resourcePaths.add(variant.path);
      resourceBytes.set(variant.path, variant.bytes);
      const record = benchmark.rasterVariants?.find((item) => item.id === entry.id && item.width === variant.width);
      if (!record || record.path !== variant.path || record.sha256 !== variant.sha256 || record.bytes !== variant.bytes
          || record.durationMs !== variant.durationMs || record.loopCount !== variant.loopCount
          || !record.browserMeasure?.decoder?.supported || record.browserMeasure?.decoder?.decodedFrames !== variant.frameCount) errors.push(`${entry.id} ${variant.width}px: benchmark differs from manifest/file identity or browser decode evidence`);
      const decoded = decodeQa.results?.find((item) => item.id === entry.id && item.width === variant.width);
      if (!decoded || decoded.path !== variant.path || decoded.sha256 !== variant.sha256 || decoded.frameCount !== variant.frameCount
          || stableStringify(decoded.frameDurationsMs) !== stableStringify(variant.frameDurationsMs)
          || decoded.decodedFrames !== variant.frameCount || decoded.supported !== true
          || typeof decoded.firstFrameDecodeMs !== 'number') errors.push(`${entry.id} ${variant.width}px: decode QA is missing or tied to a different resource`);
    }
    if (actualSizes.size !== expectedSizes.length || expectedSizes.some((size) => !actualSizes.has(size))) errors.push(`${entry.id}: raster variants do not match the canonical resolution set`);

    if (expectedSpriteIds.has(entry.id)) {
      const sprite = entry.prototypes.sprite;
      const expectedPath = `assets/animation-pilot/v2/sprites/${entry.id}-4frame-sprite.webp`;
      const bytes = verifyResource(sprite, expectedPath, `${entry.id} CSS sprite`, repoRoot, errors);
      if (sprite?.frameCount !== 4 || sprite.width !== 2048 || sprite.height !== 512
          || sprite.loopCount !== config.loopCount || stableStringify(sprite.frameDurationsMs) !== stableStringify(config.frameDurationsMs)) errors.push(`${entry.id}: CSS sprite dimensions, timing, or loop differs from the canonical scene`);
      if (stableStringify(sprite?.frameSources) !== stableStringify(entry.prototypes.sourceFrames)) errors.push(`${entry.id}: sprite frames differ from the manifest frame sources`);
      if (bytes && (bytes.subarray(0, 4).toString('ascii') !== 'RIFF' || bytes.subarray(8, 12).toString('ascii') !== 'WEBP')) errors.push(`${entry.id}: sprite file is not WebP`);
      if (sprite) {
        const measured = benchmark.spriteVariants?.find((item) => item.id === entry.id);
        if (!measured || measured.path !== sprite.path || measured.sha256 !== sprite.sha256 || measured.bytes !== sprite.bytes
            || measured.width !== sprite.width || measured.height !== sprite.height || measured.frameCount !== sprite.frameCount
            || measured.browserMeasure?.width !== sprite.width || measured.browserMeasure?.height !== sprite.height) errors.push(`${entry.id}: benchmark sprite record differs from the manifest or decoded file`);
        resourcePaths.add(sprite.path);
        resourceBytes.set(sprite.path, sprite.bytes);
      }
    } else if (entry.prototypes.sprite !== null) errors.push(`${entry.id}: unexpected CSS sprite alternative`);

    const expectedFrames = build?.frames ?? [];
    if (stableStringify(entry.prototypes.sourceFrames) !== stableStringify(expectedFrames.map(({ path, sha256: digest, bytes, width, height }) => ({ path, sha256: digest, bytes, width, height })))) {
      errors.push(`${entry.id}: prototype frame source set differs from its independent asset-build record`);
    }
    if (config.kind === 'trusted-svg-overlay-v2') {
      const composition = entry.prototypes.composition;
      const rendererBytes = safeFile(repoRoot, 'assets/animation-pilot/v2/preview/scenes.js', `${entry.id} scene renderer`, errors);
      if (!composition || composition.kind !== 'trusted-svg-scene-v2' || composition.sceneId !== sceneId
          || composition.configSha256 !== configSha || composition.configPath !== 'assets/animation-pilot/v2/scene-config.json'
          || composition.rendererPath !== 'assets/animation-pilot/v2/preview/scenes.js'
          || (rendererBytes && sha256(rendererBytes) !== composition.rendererSha256)) errors.push(`${entry.id}: trusted composition is not bound to the canonical scene config and renderer`);
      if (entry.id === 'ew-0040') {
        if (stableStringify(config.geometry.center) !== stableStringify([geometry.clock.centerX, geometry.clock.centerY])
            || stableStringify(config.geometry.handSweepDegrees) !== stableStringify([0, 1.5, 3, 4.5, 6])) errors.push('ew-0040: clock hand geometry is not bound to the poster pivot and one-second 6-degree tick');
      }
      if (entry.id === 'ew-0133' && stableStringify(config.geometry.targetBounds) !== stableStringify(geometry.three)) errors.push('ew-0133: counting overlays do not match the canonical whole-apple target bounds');
    } else if (entry.prototypes.composition !== null) errors.push(`${entry.id}: unexpected SVG composition for a raster-art scene`);
  }
  for (const id of expectedStatuses.keys()) if (!ids.has(id)) errors.push(`${id}: required v2 pilot ID is missing`);

  const runtimeResourceCount = resourcePaths.size;
  const totalRuntimeBytes = [...resourceBytes.values()].reduce((sum, value) => sum + value, 0);
  if (runtimeResourceCount > manifest.budgets.maxUniquePilotResources) errors.push('v2 pilot has more unique runtime resources than its declared budget');
  if (totalRuntimeBytes > manifest.budgets.maxTotalPilotRasterBytes) errors.push('v2 pilot runtime raster payload exceeds its declared total budget');
  for (const entry of manifest.entries) {
    const total = [...(entry.prototypes?.raster ?? []), ...(entry.prototypes?.sprite ? [entry.prototypes.sprite] : [])]
      .reduce((sum, resource) => sum + resource.bytes, 0);
    perIdAlternativeBytes.set(entry.id, total);
    if (total > manifest.budgets.maxStoredAlternativesPerIdBytes) errors.push(`${entry.id}: stored animation alternatives exceed the per-ID budget`);
  }
  if ([...resourcePaths].some((path) => path.startsWith('app/public/assets/animation-pilot/'))) errors.push('dev-only pilot resource is referenced from app/public');
  const expectedRuntimeBytes = [...resourceBytes.values()].reduce((sum, value) => sum + value, 0);
  if (benchmark.payload?.uniqueRuntimeResourceCount !== resourcePaths.size
      || benchmark.payload?.uniqueRuntimeBytes !== expectedRuntimeBytes) errors.push('v2 benchmark selected-resource totals differ from the manifest poster/raster/sprite resource set');
  const expectedStoredRasterBytes = manifest.entries.flatMap((entry) => entry.prototypes?.raster ?? []).reduce((sum, variant) => sum + variant.bytes, 0);
  const expectedStoredSpriteBytes = manifest.entries.reduce((sum, entry) => sum + (entry.prototypes?.sprite?.bytes ?? 0), 0);
  if (benchmark.payload?.storedRasterBytesAcrossAllSizes !== expectedStoredRasterBytes
      || benchmark.payload?.storedSpriteBytes !== expectedStoredSpriteBytes) errors.push('v2 benchmark stored alternatives totals differ from the manifest');
  const selectedRasterBytesAtDpr = (dpr) => manifest.entries.flatMap((entry) => {
    if (!entry.prototypes?.raster.length) return [];
    const requiredPixels = 240 * dpr;
    return [entry.prototypes.raster.find((variant) => variant.width >= requiredPixels) ?? entry.prototypes.raster.at(-1)];
  }).reduce((sum, variant) => sum + variant.bytes, 0);
  const retainedFrames = [...new Map(Object.values(buildById).flatMap((entry) => entry.frames ?? [])
    .map((frame) => [frame.path, frame])).values()];
  const retainedStoryboards = [...new Set(manifest.entries.flatMap((entry) => entry.attempts.map((attempt) => attempt.sourcePath)))];
  const retainedFrameBytes = retainedFrames.reduce((sum, frame) => sum + frame.bytes, 0);
  const retainedStoryboardBytes = retainedStoryboards.reduce((sum, path) => {
    const bytes = safeFile(repoRoot, path, 'v2 benchmark storyboard source', errors);
    return sum + (bytes?.length ?? 0);
  }, 0);
  if (benchmark.payload?.selectedRasterBytesAt240CssPxDpr2 !== selectedRasterBytesAtDpr(2)
      || benchmark.payload?.selectedRasterBytesAt240CssPxDpr4 !== selectedRasterBytesAtDpr(4)
      || benchmark.payload?.retainedFramePngCount !== retainedFrames.length
      || benchmark.payload?.retainedFramePngBytes !== retainedFrameBytes
      || benchmark.payload?.retainedStoryboardPngCount !== retainedStoryboards.length
      || benchmark.payload?.retainedStoryboardPngBytes !== retainedStoryboardBytes
      || benchmark.payload?.fullDevImageBytes !== expectedRuntimeBytes + retainedFrameBytes + retainedStoryboardBytes) {
    errors.push('v2 benchmark selected-resolution or full retained image totals differ from the pilot files');
  }
  const give = manifest.entries.find((entry) => entry.id === 'ew-0074');
  const giveRaster = give?.prototypes?.raster.find((variant) => variant.width === 512);
  const giveSprite = give?.prototypes?.sprite;
  if (benchmark.approachComparison?.id !== 'ew-0074' || benchmark.approachComparison?.sameArtwork !== true
      || !benchmark.approachComparison?.animatedWebp || !benchmark.approachComparison?.cssSprite
      || benchmark.approachComparison?.animatedWebp?.path !== giveRaster?.path
      || benchmark.approachComparison?.animatedWebp?.bytes !== giveRaster?.bytes
      || benchmark.approachComparison?.cssSprite?.path !== giveSprite?.path
      || benchmark.approachComparison?.cssSprite?.bytes !== giveSprite?.bytes
      || stableStringify(benchmark.approachComparison?.sourceFrames) !== stableStringify(give?.prototypes?.sourceFrames.map(({ path, sha256: digest, bytes }) => ({ path, sha256: digest, bytes })))) {
    errors.push('v2 benchmark must compare both motion approaches on the same give artwork');
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const requested = process.argv[2];
  const manifests = requested
    ? [resolve(root, requested.startsWith('assets/') ? requested : `assets/animation-pilot/${requested}/manifest.json`)]
    : ['assets/animation-pilot/v1/manifest.json', 'assets/animation-pilot/v2/manifest.json'].map((path) => resolve(root, path));
  for (const manifestPath of manifests) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const errors = validateAnimationPilotManifest(manifest, root);
    if (errors.length) {
      console.error(errors.join('\n'));
      process.exitCode = 1;
    } else {
      console.log(`Animation pilot v${manifest.schemaVersion} valid: ${manifest.entries.length} IDs, ${manifest.entries.reduce((sum, entry) => sum + (entry.prototypes?.raster.length ?? 0), 0)} WebP variants; production static manifest remains separate.`);
    }
  }
}
