import Ajv2020 from 'ajv/dist/2020.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectAnimatedWebp } from './animation-webp.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schema = JSON.parse(readFileSync(resolve(root, 'assets/animation-pilot/v1/manifest.schema.json'), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addFormat('date-time', { type: 'string', validate: (value) => /T.*(?:Z|[+-][0-9]{2}:[0-9]{2})$/.test(value) && !Number.isNaN(Date.parse(value)) });
const validateShape = ajv.compile(schema);
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

export function validateAnimationPilotManifest(manifest, repoRoot = root) {
  const errors = [];
  if (!validateShape(manifest)) {
    errors.push(...validateShape.errors.map((error) => `${error.instancePath || '/'} ${error.message}`));
    return errors;
  }

  const assets = JSON.parse(readFileSync(resolve(repoRoot, 'data/content/assets-v1.json'), 'utf8'));
  const approvedById = new Map(assets.assets.filter((asset) => asset.status === 'approved').map((asset) => [asset.id, asset]));
  const benchmark = JSON.parse(readFileSync(resolve(repoRoot, 'assets/animation-pilot/v1/benchmark.json'), 'utf8'));
  const decodeQa = JSON.parse(readFileSync(resolve(repoRoot, 'assets/animation-pilot/v1/animated-webp-decode-qa.json'), 'utf8'));
  const ids = new Set();
  const expectedStatuses = new Map([
    ['ew-0040', 'animated'], ['ew-0042', 'animated'], ['ew-0074', 'missing-artwork'],
    ['ew-0087', 'static-only'], ['ew-0089', 'missing-artwork'], ['ew-0093', 'missing-artwork'],
    ['ew-0119', 'missing-artwork'], ['ew-0133', 'animated'], ['ew-0149', 'missing-artwork'],
  ]);
  const expectedIds = new Set(expectedStatuses.keys());
  if (manifest.entries.length !== expectedIds.size) errors.push(`expected ${expectedIds.size} pilot entries`);

  for (const entry of manifest.entries) {
    if (ids.has(entry.id)) errors.push(`${entry.id}: duplicate pilot ID`);
    ids.add(entry.id);
    if (!expectedIds.has(entry.id)) errors.push(`${entry.id}: ID is outside the approved pilot roster`);
    if (expectedStatuses.get(entry.id) !== entry.status) errors.push(`${entry.id}: pilot status differs from recorded generation/approval outcome`);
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
    } else if (approved) errors.push(`${entry.id}: approved ID cannot have a null poster`);

    if (entry.status === 'animated') {
      if (!approved) errors.push(`${entry.id}: animated prototype requires an approved poster`);
      if (!entry.prototypes) continue;
      const variantSizes = new Set();
      for (const variant of entry.prototypes.raster) {
        if (!variant.path.startsWith('assets/animation-pilot/v1/benchmark/animated/')) errors.push(`${entry.id}: animation must remain in the dev-only pilot directory`);
        if (variant.path.includes('..') || variant.path.startsWith('app/public/')) errors.push(`${entry.id}: unsafe or production animation path`);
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
        } catch (error) {
          errors.push(`${entry.id} ${variant.width}px: ${error.message}`);
        }
      }
      if (variantSizes.size !== 3 || ![512, 768, 1024].every((size) => variantSizes.has(size))) errors.push(`${entry.id}: expected 512/768/1024 resolution variants`);
      const composition = entry.prototypes.composition;
      const sceneBytes = readFileSync(resolve(repoRoot, composition.sourcePath));
      if (sha256(sceneBytes) !== composition.sourceSha256) errors.push(`${entry.id}: trusted composition source SHA mismatch`);
      if (!['clock', 'eye', 'three'].includes(composition.scene)) errors.push(`${entry.id}: unsupported composition type`);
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifestPath = resolve(root, process.argv[2] ?? 'assets/animation-pilot/v1/manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const errors = validateAnimationPilotManifest(manifest, root);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Animation pilot manifest valid: ${manifest.entries.length} IDs, ${manifest.entries.flatMap((entry) => entry.prototypes?.raster ?? []).length} WebP variants; production static manifest remains separate.`);
  }
}
