import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { importApprovedBatchAssets } from '../scripts/import-approved-batch-assets.mjs';
import { decodedWebpFixtures } from './helpers/content-fixtures.mjs';

const repositoryRoot = resolve(new URL('..', import.meta.url).pathname);
const batchRoot = 'assets/batches/B01/v1';
const batchPath = `${batchRoot}/manifest.json`;
const productionPath = 'data/content/assets-v1.json';
const ids = ['ew-0001', 'ew-0002', 'ew-0003'];
let webpPromise;

function hash(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function readJson(rootDir, path) {
  return JSON.parse(readFileSync(join(rootDir, path), 'utf8'));
}

function writeJson(rootDir, path, value) {
  writeFileSync(join(rootDir, path), `${JSON.stringify(value, null, 2)}\n`);
}

function pngStub(width, height) {
  const bytes = Buffer.alloc(24);
  Buffer.from('89504e470d0a1a0a', 'hex').copy(bytes, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write('IHDR', 12, 4, 'ascii');
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

function setOwnerDecision(candidate, status) {
  candidate.status = status === 'approved' ? 'approved-by-owner'
    : status === 'rejected' ? 'rejected-by-owner' : 'candidate-pending-owner-review';
  candidate.ownerReview = status === 'pending'
    ? {
      status,
      reviewedFilePath: null,
      reviewedFileSha256: null,
      reviewer: null,
      reviewedAt: null,
      decisionDocument: null,
      notes: null,
    }
    : {
      status,
      reviewedFilePath: candidate.assets.reviewWebp.path,
      reviewedFileSha256: candidate.assets.reviewWebp.sha256,
      reviewer: 'Владелец проекта',
      reviewedAt: '2026-12-15T11:36:37Z',
      decisionDocument: 'docs/content/B01_OWNER_DECISION.md',
      notes: 'Синтетическое решение для теста.',
    };
}

function writeSyntheticEvidence(rootDir, batch) {
  const rows = batch.candidates.map((candidate) => `| ${candidate.id} | ${candidate.lemma} | \`${candidate.assets.reviewWebp.sha256}\` |`).join('\n');
  const approvalTable = `# Synthetic test evidence\n\n| ID | Lemma | SHA-256 WebP |\n| --- | --- | --- |\n${rows}\n`;
  writeFileSync(join(rootDir, 'codex/reviews/002-b01-review.md'), approvalTable);
  writeFileSync(join(rootDir, 'docs/content/B01_OWNER_DECISION.md'), approvalTable);
}

async function createImportFixture() {
  const rootDir = mkdtempSync(join(tmpdir(), 'englishwords-batch-import-'));
  const directories = [
    'data/content', 'app/public/assets/vocabulary', 'docs/content', 'codex/reviews',
    `${batchRoot}/source`, `${batchRoot}/master-v2`, `${batchRoot}/review-webp-v2`,
  ];
  for (const directory of directories) mkdirSync(join(rootDir, directory), { recursive: true });

  for (const path of [
    'data/content/assets-v1.json', 'data/content/starter-v1.json', 'data/content/production-batches-v1.json',
    'data/content/pilot-assets-v1.json', 'docs/content/PRODUCTION_PLAN.md',
    'docs/content/B01_OWNER_DECISION.md', 'docs/content/B01_PEOPLE.md', 'codex/reviews/002-b01-review.md',
    batchPath,
  ]) copyFileSync(join(repositoryRoot, path), join(rootDir, path));

  const production = readJson(rootDir, productionPath);
  const batch = readJson(rootDir, batchPath);
  for (const candidate of batch.candidates) {
    const row = production.assets.find(({ id }) => id === candidate.id);
    row.status = 'planned';
    row.sha256 = null;
    row.provenance = null;
  }
  writeJson(rootDir, productionPath, production);
  for (const asset of production.assets.filter(({ status }) => status === 'approved')) {
    copyFileSync(join(repositoryRoot, 'app/public', asset.path), join(rootDir, 'app/public', asset.path));
  }

  batch.candidates = batch.candidates.filter(({ id }) => ids.includes(id));
  const webps = await (webpPromise ??= decodedWebpFixtures(4));
  batch.candidates.forEach((candidate, index) => {
    const sourceBytes = pngStub(1254, 1254);
    const masterBytes = pngStub(1024, 1024);
    const webpBytes = webps[index];
    writeFileSync(join(rootDir, candidate.assets.source.path), sourceBytes);
    writeFileSync(join(rootDir, candidate.assets.master.path), masterBytes);
    writeFileSync(join(rootDir, candidate.assets.reviewWebp.path), webpBytes);
    for (const [descriptor, bytes] of [
      [candidate.assets.source, sourceBytes],
      [candidate.assets.master, masterBytes],
      [candidate.assets.reviewWebp, webpBytes],
    ]) {
      descriptor.bytes = bytes.length;
      descriptor.sha256 = hash(bytes);
    }
    setOwnerDecision(candidate, 'pending');
  });
  batch.independentReview.candidates = batch.candidates.map((candidate) => ({
    id: candidate.id,
    webpSha256: candidate.assets.reviewWebp.sha256,
  }));
  batch.status = 'owner-review-in-progress';
  writeJson(rootDir, batchPath, batch);
  writeSyntheticEvidence(rootDir, batch);

  const preservedBytes = readFileSync(join(rootDir, 'app/public/assets/vocabulary/ew-0025.webp'));
  return { rootDir, webps, preservedBytes };
}

async function withFixture(fn) {
  const fixture = await createImportFixture();
  try {
    await fn(fixture);
  } finally {
    rmSync(fixture.rootDir, { recursive: true, force: true });
  }
}

function approve(rootDir, selectedIds = ids) {
  const batch = readJson(rootDir, batchPath);
  for (const candidate of batch.candidates) {
    if (selectedIds.includes(candidate.id)) setOwnerDecision(candidate, 'approved');
  }
  writeJson(rootDir, batchPath, batch);
}

function assertNoNewPublicFiles(rootDir) {
  for (const id of ids) assert.equal(existsSync(join(rootDir, `app/public/assets/vocabulary/${id}.webp`)), false, `${id} must not be imported`);
}

test('batch importer rejects pending, rejected, mixed, and unreviewed candidates before writing', async (t) => {
  await t.test('pending', async () => withFixture(async ({ rootDir }) => {
    const manifestBefore = readFileSync(join(rootDir, productionPath));
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /only SHA-bound owner-approved/u);
    assert.deepEqual(readFileSync(join(rootDir, productionPath)), manifestBefore);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('rejected', async () => withFixture(async ({ rootDir }) => {
    const batch = readJson(rootDir, batchPath);
    setOwnerDecision(batch.candidates[0], 'rejected');
    writeJson(rootDir, batchPath, batch);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /only SHA-bound owner-approved/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('mixed approved and pending', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const manifestBefore = readFileSync(join(rootDir, productionPath));
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: ids.slice(0, 2) }), /only SHA-bound owner-approved/u);
    assert.deepEqual(readFileSync(join(rootDir, productionPath)), manifestBefore);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('not present in independent review', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const batch = readJson(rootDir, batchPath);
    batch.independentReview.candidates = [];
    writeJson(rootDir, batchPath, batch);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /accepted independent review|not approved by the recorded independent review/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('pending independent review remains ineligible for import', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const batch = readJson(rootDir, batchPath);
    batch.independentReview = {
      status: 'pending',
      reviewer: 'ChatGPT',
      reviewedHead: null,
      reviewPackage: 'docs/content/B01_PEOPLE.md',
      candidates: [],
    };
    writeJson(rootDir, batchPath, batch);
    await assert.rejects(
      importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }),
      /batch must record an accepted independent review/u,
    );
    assertNoNewPublicFiles(rootDir);
  }));
});

test('batch importer binds approval, review, catalog membership, and exact file hashes', async (t) => {
  await t.test('wrong owner SHA', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const batch = readJson(rootDir, batchPath);
    batch.candidates[0].ownerReview.reviewedFileSha256 = 'f'.repeat(64);
    writeJson(rootDir, batchPath, batch);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /approval or independent review is bound/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('review SHA mismatch', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const batch = readJson(rootDir, batchPath);
    batch.independentReview.candidates[0].webpSha256 = 'a'.repeat(64);
    writeJson(rootDir, batchPath, batch);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /independent review SHA-256 does not match/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('candidate not in requested batch', async () => withFixture(async ({ rootDir }) => {
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B02', revision: 1, ids: [ids[0]] }), /batch manifest|asset file is missing/u);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: ['ew-0143'] }), /does not belong to batch/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('batch manifest cannot claim a member from another planned batch', async () => withFixture(async ({ rootDir }) => {
    const batch = readJson(rootDir, batchPath);
    batch.candidates[0].id = 'ew-0011';
    batch.independentReview.candidates[0].id = 'ew-0011';
    writeJson(rootDir, batchPath, batch);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /not a planned member of batch B01/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('unknown production batch is rejected from the plan before filesystem lookup', async () => withFixture(async ({ rootDir }) => {
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B99', revision: 1, ids: [ids[0]] }), /unknown production batch B99/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('catalog lemma mismatch', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const catalog = readJson(rootDir, 'data/content/starter-v1.json');
    catalog.entries.find(({ id }) => id === ids[0]).lemma = 'other';
    writeJson(rootDir, 'data/content/starter-v1.json', catalog);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /does not map consistently/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('tampered source bytes', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const batch = readJson(rootDir, batchPath);
    writeFileSync(join(rootDir, batch.candidates[0].assets.source.path), Buffer.from('changed source'));
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /source bytes or SHA-256/u);
    assertNoNewPublicFiles(rootDir);
  }));
});

test('batch importer rejects missing, invalid, symlinked, and conflicting destinations', async (t) => {
  await t.test('missing candidate file', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const batch = readJson(rootDir, batchPath);
    unlinkSync(join(rootDir, batch.candidates[0].assets.reviewWebp.path));
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /asset file is missing/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('invalid WebP with matching manifest SHA', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const batch = readJson(rootDir, batchPath);
    const candidate = batch.candidates[0];
    const bytes = Buffer.from('not a WebP');
    writeFileSync(join(rootDir, candidate.assets.reviewWebp.path), bytes);
    candidate.assets.reviewWebp.bytes = bytes.length;
    candidate.assets.reviewWebp.sha256 = hash(bytes);
    candidate.ownerReview.reviewedFileSha256 = hash(bytes);
    batch.independentReview.candidates[0].webpSha256 = hash(bytes);
    writeJson(rootDir, batchPath, batch);
    writeSyntheticEvidence(rootDir, batch);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /invalid WebP/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('a bad member of a multi-file import prevents every write', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, ids.slice(0, 2));
    const batch = readJson(rootDir, batchPath);
    const candidate = batch.candidates[1];
    const bytes = Buffer.from('broken second image');
    writeFileSync(join(rootDir, candidate.assets.reviewWebp.path), bytes);
    candidate.assets.reviewWebp.bytes = bytes.length;
    candidate.assets.reviewWebp.sha256 = hash(bytes);
    candidate.ownerReview.reviewedFileSha256 = hash(bytes);
    batch.independentReview.candidates[1].webpSha256 = hash(bytes);
    writeJson(rootDir, batchPath, batch);
    writeSyntheticEvidence(rootDir, batch);
    const manifestBefore = readFileSync(join(rootDir, productionPath));
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: ids.slice(0, 2) }), /invalid WebP/u);
    assert.deepEqual(readFileSync(join(rootDir, productionPath)), manifestBefore);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('symlinked candidate path', async () => withFixture(async ({ rootDir }) => {
    approve(rootDir, [ids[0]]);
    const batch = readJson(rootDir, batchPath);
    const path = join(rootDir, batch.candidates[0].assets.reviewWebp.path);
    const target = join(rootDir, batch.candidates[1].assets.reviewWebp.path);
    unlinkSync(path);
    symlinkSync(target, path);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /symbolic link/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('pre-existing file at a planned destination', async () => withFixture(async ({ rootDir, webps }) => {
    approve(rootDir, [ids[0]]);
    const target = join(rootDir, `app/public/assets/vocabulary/${ids[0]}.webp`);
    writeFileSync(target, webps[3]);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /planned production row already contains/u);
    assert.equal(readFileSync(target).equals(webps[3]), true);
  }));
});

test('partial imports are atomic, idempotent, and preserve prior approved assets', async () => {
  await withFixture(async ({ rootDir, preservedBytes }) => {
    approve(rootDir);
    const baselineManifest = readJson(rootDir, productionPath);
    const baselineApproved = baselineManifest.assets.filter(({ status }) => status === 'approved').length;
    const baselinePlanned = baselineManifest.assets.filter(({ status }) => status === 'planned').length;
    const first = await importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: ids.slice(0, 2) });
    assert.deepEqual(first, { imported: ids.slice(0, 2), alreadyImported: [] });
    const firstManifest = readJson(rootDir, productionPath);
    assert.equal(firstManifest.assets.filter(({ status }) => status === 'approved').length, baselineApproved + 2);
    assert.equal(firstManifest.assets.filter(({ status }) => status === 'planned').length, baselinePlanned - 2);
    assert.deepEqual(await importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: ids.slice(0, 2) }), {
      imported: [], alreadyImported: ids.slice(0, 2),
    });

    const full = await importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids });
    assert.deepEqual(full, { imported: [ids[2]], alreadyImported: ids.slice(0, 2) });
    const production = readJson(rootDir, productionPath);
    assert.equal(production.assets.filter(({ status }) => status === 'approved').length, baselineApproved + 3);
    assert.equal(production.assets.filter(({ status }) => status === 'planned').length, baselinePlanned - 3);
    assert.deepEqual(readFileSync(join(rootDir, 'app/public/assets/vocabulary/ew-0025.webp')), preservedBytes);
    for (const candidate of readJson(rootDir, batchPath).candidates) {
      const asset = production.assets.find(({ id }) => id === candidate.id);
      const bytes = readFileSync(join(rootDir, 'app/public', asset.path));
      assert.equal(asset.status, 'approved');
      assert.equal(hash(bytes), candidate.assets.reviewWebp.sha256);
      assert.equal(asset.provenance.reviewer, candidate.ownerReview.reviewer);
      assert.equal(asset.provenance.reviewedAt, candidate.ownerReview.reviewedAt);
      assert.match(asset.provenance.promptRevision, /sha256=[a-f0-9]{64}$/u);
    }
  });
});

test('dry-run verifies approved candidates without changing production files or manifest', async () => {
  await withFixture(async ({ rootDir }) => {
    approve(rootDir);
    const manifestBefore = readFileSync(join(rootDir, productionPath));
    const result = await importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids, dryRun: true });
    assert.deepEqual(result, { dryRun: true, validated: ids, alreadyImported: [] });
    assert.deepEqual(readFileSync(join(rootDir, productionPath)), manifestBefore);
    assertNoNewPublicFiles(rootDir);
  });
});

test('batch importer rejects duplicate IDs, hashes, and unsafe request metadata', async (t) => {
  await t.test('duplicate requested ID', async () => withFixture(async ({ rootDir }) => {
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0], ids[0]] }), /duplicate values/u);
  }));

  await t.test('duplicate candidate hash', async () => withFixture(async ({ rootDir }) => {
    const batch = readJson(rootDir, batchPath);
    batch.candidates[1].assets.reviewWebp.sha256 = batch.candidates[0].assets.reviewWebp.sha256;
    batch.independentReview.candidates[1].webpSha256 = batch.candidates[0].assets.reviewWebp.sha256;
    writeJson(rootDir, batchPath, batch);
    writeSyntheticEvidence(rootDir, batch);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: 1, ids: [ids[0]] }), /duplicate values/u);
    assertNoNewPublicFiles(rootDir);
  }));

  await t.test('unsafe batch/revision path', async () => withFixture(async ({ rootDir }) => {
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: '../B01', revision: 1, ids: [ids[0]] }), /batch ID is invalid/u);
    await assert.rejects(importApprovedBatchAssets({ rootDir, batchId: 'B01', revision: '../1', ids: [ids[0]] }), /revision must be/u);
    assertNoNewPublicFiles(rootDir);
  }));
});
