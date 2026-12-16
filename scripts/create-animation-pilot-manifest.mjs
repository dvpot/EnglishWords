import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = join(root, 'assets/animation-pilot/v1');
const assetManifest = JSON.parse(readFileSync(join(root, 'data/content/assets-v1.json'), 'utf8'));
const lexicon = JSON.parse(readFileSync(join(root, 'data/content/starter-v1.json'), 'utf8'));
const benchmark = JSON.parse(readFileSync(join(pilotDir, 'benchmark.json'), 'utf8'));
const approved = new Map(assetManifest.assets.filter((asset) => asset.status === 'approved').map((asset) => [asset.id, asset]));
const wordById = new Map(lexicon.entries.map((entry) => [entry.id, entry]));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const scenesPath = 'assets/animation-pilot/v1/preview/scenes.js';
const scenesSha256 = sha256(readFileSync(join(root, scenesPath)));

const rows = [
  ['ew-0040', 'clock', 'animated', 'clock', 'Второй пилот показывает движение стрелки; WebP и управляемый SVG-сценарий.'],
  ['ew-0042', 'eye', 'animated', 'eye', 'Проверка слабого эффекта: пульсация выделения сравнивается с утверждённой стрелкой.'],
  ['ew-0074', 'give', 'missing-artwork', null, 'Постер-кандидат не создан: встроенный ImageGen завершился connection failed без выходного файла.'],
  ['ew-0087', 'drink', 'static-only', null, 'Утверждённая композиция уже показывает человека со стаканом у рта; отдельное движение не добавлено.'],
  ['ew-0089', 'walk', 'missing-artwork', null, 'Нет утверждённого постера и созданного пилотного исходника; действие не прототипировалось без исходного artwork.'],
  ['ew-0093', 'open', 'missing-artwork', null, 'Нет утверждённого постера и созданного пилотного исходника; действие не прототипировалось без исходного artwork.'],
  ['ew-0119', 'full', 'missing-artwork', null, 'Нет утверждённого постера и созданного пилотного исходника; действие не прототипировалось без исходного artwork.'],
  ['ew-0133', 'three', 'animated', 'three', 'Последовательная подсветка считает ровно три неподвижных яблока; WebP и управляемый SVG-сценарий.'],
  ['ew-0149', 'up', 'missing-artwork', null, 'Нет утверждённого постера и созданного пилотного исходника; действие не прототипировалось без исходного artwork.'],
];

const entries = rows.map(([id, expectedLemma, status, scene, reason]) => {
  const word = wordById.get(id);
  assert.ok(word, `${id}: lexicon entry missing`);
  assert.equal(word.lemma, expectedLemma, `${id}: pilot roster lemma mismatch`);
  const posterAsset = approved.get(id);
  const poster = posterAsset ? {
    path: posterAsset.path,
    sha256: posterAsset.sha256,
    width: posterAsset.width,
    height: posterAsset.height,
    approved: true,
  } : null;
  const variants = benchmark.animatedVariants.filter((variant) => variant.id === id).map((variant) => ({
    kind: 'animated-webp',
    format: 'image/webp',
    path: variant.path,
    sha256: variant.sha256,
    bytes: variant.bytes,
    width: variant.size,
    height: variant.size,
    durationMs: variant.durationMs,
    motionDurationMs: variant.motionDurationMs,
    cyclePauseMs: variant.cyclePauseMs,
    frameCount: variant.frameCount,
    loopCount: 0,
    quality: variant.quality,
  }));
  const prototypes = status === 'animated' ? {
    raster: variants,
    composition: {
      kind: 'trusted-svg-scene-v1',
      scene,
      sourcePath: scenesPath,
      sourceSha256: scenesSha256,
      renderer: 'Доверенная SVG-сцена из allowlist; content data не содержит SVG или JavaScript.',
    },
  } : null;
  return {
    id,
    lemma: word.lemma,
    meaningRu: word.meaning.ru,
    status,
    reason,
    poster,
    prototypes,
  };
});

const payload = {
  schemaVersion: 1,
  task: 'Task 002C-A',
  generatedAt: new Date().toISOString(),
  lifecycle: 'только dev; не утверждено для production; вне app/public',
  timing: benchmark.timing,
  entries,
};
writeFileSync(join(pilotDir, 'manifest.json'), `${JSON.stringify(payload, null, 2)}\n`);
console.log(JSON.stringify({ entries: entries.length, animatedWebpVariants: entries.flatMap((entry) => entry.prototypes?.raster ?? []).length, missingArtwork: entries.filter((entry) => entry.status === 'missing-artwork').map((entry) => entry.id), manifest: 'assets/animation-pilot/v1/manifest.json' }, null, 2));
