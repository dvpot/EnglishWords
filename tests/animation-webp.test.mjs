import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectAnimatedWebp, readWebpChunks } from '../scripts/animation-webp.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = join(root, 'assets/animation-pilot/v1');
const benchmark = JSON.parse(readFileSync(join(pilotDir, 'benchmark.json'), 'utf8'));

test('pilot animated WebP files match their recorded RIFF metadata and hashes', () => {
  assert.equal(benchmark.animatedVariants.length, 9);
  for (const variant of benchmark.animatedVariants) {
    const bytes = readFileSync(join(root, variant.path));
    const digest = createHash('sha256').update(bytes).digest('hex');
    const parsed = inspectAnimatedWebp(bytes);
    assert.equal(digest, variant.sha256, `${variant.path}: SHA-256 mismatch`);
    assert.equal(parsed.width, variant.size, `${variant.path}: width mismatch`);
    assert.equal(parsed.height, variant.size, `${variant.path}: height mismatch`);
    assert.equal(parsed.frameCount, 13, `${variant.path}: frame count mismatch`);
    assert.deepEqual(parsed.durations, [...Array(12).fill(125), 2000], `${variant.path}: frame timing mismatch`);
    assert.equal(parsed.durationMs, 3500, `${variant.path}: cycle duration mismatch`);
  }
});

test('WebP RIFF reader rejects truncated and invalid containers', () => {
  assert.throws(() => readWebpChunks(Buffer.from('not-webp')), /invalid WebP RIFF header/);
  const valid = readFileSync(join(root, benchmark.animatedVariants[0].path));
  const truncated = valid.subarray(0, valid.length - 1);
  assert.throws(() => readWebpChunks(truncated), /RIFF length|truncated/);
});
