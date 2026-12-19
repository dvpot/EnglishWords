import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { importApprovedPilotAssets } from '../scripts/import-approved-pilot-assets.mjs';
import { validateContent } from '../scripts/content-validation.mjs';
import { PILOT_ASSETS, pilotAssetPaths } from '../scripts/pilot-assets-config.mjs';
import { preparePilotAssets } from '../scripts/prepare-pilot-assets.mjs';
import { decodedWebpFixtures } from './helpers/content-fixtures.mjs';

const repositoryRoot = resolve(new URL('..', import.meta.url).pathname);
const fixtureManifestPaths = ['data/content/pilot-assets-v1.json', 'data/content/assets-v1.json', 'data/content/starter-v1.json'];
let webpFixturePromise;

function syntheticWebps() {
  webpFixturePromise ??= decodedWebpFixtures(PILOT_ASSETS.length);
  return webpFixturePromise;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function hash(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

async function createImportFixture() {
  const rootDir = mkdtempSync(join(tmpdir(), 'englishwords-pilot-import-'));
  for (const directory of [
    'data/content',
    'app/public/licenses',
    'app/public/assets/vocabulary',
    'assets/pilot/v1/source',
    'assets/pilot/v1/master',
    'assets/pilot/v1/review-webp',
  ]) mkdirSync(join(rootDir, directory), { recursive: true });
  for (const path of fixtureManifestPaths) copyFileSync(join(repositoryRoot, path), join(rootDir, path));
  copyFileSync(join(repositoryRoot, 'data/content/CMUDICT-LICENSE.txt'), join(rootDir, 'data/content/CMUDICT-LICENSE.txt'));
  copyFileSync(join(repositoryRoot, 'app/public/licenses/CMUDICT-LICENSE.txt'), join(rootDir, 'app/public/licenses/CMUDICT-LICENSE.txt'));

  const pilot = readJson(join(rootDir, 'data/content/pilot-assets-v1.json'));
  const production = readJson(join(rootDir, 'data/content/assets-v1.json'));
  for (const { id } of PILOT_ASSETS) {
    const row = production.assets.find((asset) => asset.id === id);
    row.status = 'planned';
    row.sha256 = null;
    row.provenance = null;
  }
  for (const asset of production.assets.filter(({ status }) => status === 'approved')) {
    copyFileSync(join(repositoryRoot, 'app/public', asset.path), join(rootDir, 'app/public', asset.path));
  }
  const baselineApproved = production.assets.filter(({ status }) => status === 'approved').length;
  const baselinePlanned = production.assets.filter(({ status }) => status === 'planned').length;
  writeJson(join(rootDir, 'data/content/assets-v1.json'), production);
  const webps = await syntheticWebps();
  pilot.assets.forEach((asset, index) => {
    const paths = pilotAssetPaths(asset.id);
    copyFileSync(join(repositoryRoot, paths.source), join(rootDir, paths.source));
    copyFileSync(join(repositoryRoot, paths.master), join(rootDir, paths.master));
    const bytes = webps[index];
    writeFileSync(join(rootDir, paths.productionCandidate), bytes);
    asset.productionCandidate.bytes = bytes.length;
    asset.productionCandidate.sha256 = hash(bytes);
    asset.productionCandidate.encoder = 'synthetic Chromium test fixture';
    asset.ownerReview = {
      status: 'pending',
      reviewedFilePath: null,
      reviewedFileSha256: null,
      reviewer: null,
      reviewedAt: null,
      notes: null,
    };
    asset.status = 'candidate-pending-owner-review';
  });
  writeJson(join(rootDir, 'data/content/pilot-assets-v1.json'), pilot);
  return { rootDir, webps, baselineApproved, baselinePlanned };
}

function setOwnerDecision(asset, status) {
  asset.status = status === 'pending' ? 'candidate-pending-owner-review' : status;
  asset.ownerReview = status === 'pending'
    ? { status, reviewedFilePath: null, reviewedFileSha256: null, reviewer: null, reviewedAt: null, notes: null }
    : {
      status,
      reviewedFilePath: asset.productionCandidate.path,
      reviewedFileSha256: asset.productionCandidate.sha256,
      reviewer: 'synthetic fixture reviewer',
      reviewedAt: '2026-12-15T12:00:00Z',
      notes: 'Синтетическое решение только для проверки импортера.',
    };
}

async function withImportFixture(run) {
  const fixture = await createImportFixture();
  try {
    return await run(fixture);
  } finally {
    rmSync(fixture.rootDir, { recursive: true, force: true });
  }
}

function assertNoImportedFiles(rootDir) {
  for (const { id } of PILOT_ASSETS) {
    assert.equal(existsSync(join(rootDir, 'app/public/assets/vocabulary', `${id}.webp`)), false, `${id} must not be imported`);
  }
}

test('pending owner decision blocks import without changing production files', async () => {
  await withImportFixture(async ({ rootDir }) => {
    const manifestPath = join(rootDir, 'data/content/assets-v1.json');
    const manifestBefore = readFileSync(manifestPath);
    await assert.rejects(importApprovedPilotAssets({ rootDir, ids: [PILOT_ASSETS[0].id] }), /only SHA-bound owner-approved candidates/u);
    assert.deepEqual(readFileSync(manifestPath), manifestBefore);
    assertNoImportedFiles(rootDir);
  });
});

test('rejected candidates remain outside production', async () => {
  await withImportFixture(async ({ rootDir }) => {
    const pilotPath = join(rootDir, 'data/content/pilot-assets-v1.json');
    const pilot = readJson(pilotPath);
    setOwnerDecision(pilot.assets[0], 'rejected');
    writeJson(pilotPath, pilot);
    const manifestBefore = readFileSync(join(rootDir, 'data/content/assets-v1.json'));

    await assert.rejects(importApprovedPilotAssets({ rootDir, ids: [PILOT_ASSETS[0].id] }), /only SHA-bound owner-approved candidates/u);
    assert.deepEqual(readFileSync(join(rootDir, 'data/content/assets-v1.json')), manifestBefore);
    assertNoImportedFiles(rootDir);
  });
});

test('a mixed approved and pending request is rejected atomically', async () => {
  await withImportFixture(async ({ rootDir }) => {
    const pilotPath = join(rootDir, 'data/content/pilot-assets-v1.json');
    const pilot = readJson(pilotPath);
    setOwnerDecision(pilot.assets[0], 'approved');
    writeJson(pilotPath, pilot);
    const manifestPath = join(rootDir, 'data/content/assets-v1.json');
    const manifestBefore = readFileSync(manifestPath);

    await assert.rejects(importApprovedPilotAssets({ rootDir, ids: [PILOT_ASSETS[0].id, PILOT_ASSETS[1].id] }), /only SHA-bound owner-approved candidates/u);
    assert.deepEqual(readFileSync(manifestPath), manifestBefore);
    assertNoImportedFiles(rootDir);
  });
});

test('approval bound to a different SHA-256 is rejected before import', async () => {
  await withImportFixture(async ({ rootDir }) => {
    const pilotPath = join(rootDir, 'data/content/pilot-assets-v1.json');
    const pilot = readJson(pilotPath);
    setOwnerDecision(pilot.assets[0], 'approved');
    pilot.assets[0].ownerReview.reviewedFileSha256 = 'f'.repeat(64);
    writeJson(pilotPath, pilot);
    const manifestBefore = readFileSync(join(rootDir, 'data/content/assets-v1.json'));

    await assert.rejects(importApprovedPilotAssets({ rootDir, ids: [PILOT_ASSETS[0].id] }), /SHA-256 does not match the current WebP/u);
    assert.deepEqual(readFileSync(join(rootDir, 'data/content/assets-v1.json')), manifestBefore);
    assertNoImportedFiles(rootDir);
  });
});

test('missing and malformed candidate files fail closed', async (t) => {
  await t.test('missing approved candidate', async () => withImportFixture(async ({ rootDir }) => {
    const pilotPath = join(rootDir, 'data/content/pilot-assets-v1.json');
    const pilot = readJson(pilotPath);
    setOwnerDecision(pilot.assets[0], 'approved');
    writeJson(pilotPath, pilot);
    unlinkSync(join(rootDir, pilot.assets[0].productionCandidate.path));
    await assert.rejects(importApprovedPilotAssets({ rootDir, ids: [PILOT_ASSETS[0].id] }), /asset file is missing/u);
    assertNoImportedFiles(rootDir);
  }));

  await t.test('invalid WebP with a matching decision hash', async () => withImportFixture(async ({ rootDir }) => {
    const pilotPath = join(rootDir, 'data/content/pilot-assets-v1.json');
    const pilot = readJson(pilotPath);
    const asset = pilot.assets[0];
    setOwnerDecision(asset, 'approved');
    const invalidBytes = Buffer.from('not a WebP image');
    writeFileSync(join(rootDir, asset.productionCandidate.path), invalidBytes);
    asset.productionCandidate.sha256 = hash(invalidBytes);
    asset.productionCandidate.bytes = invalidBytes.length;
    asset.ownerReview.reviewedFileSha256 = asset.productionCandidate.sha256;
    writeJson(pilotPath, pilot);
    await assert.rejects(importApprovedPilotAssets({ rootDir, ids: [asset.id] }));
    assertNoImportedFiles(rootDir);
  }));
});

test('a symlinked candidate path is rejected', async () => {
  await withImportFixture(async ({ rootDir }) => {
    const pilotPath = join(rootDir, 'data/content/pilot-assets-v1.json');
    const pilot = readJson(pilotPath);
    setOwnerDecision(pilot.assets[0], 'approved');
    writeJson(pilotPath, pilot);
    const candidatePath = join(rootDir, pilot.assets[0].productionCandidate.path);
    const targetPath = join(rootDir, pilot.assets[1].productionCandidate.path);
    unlinkSync(candidatePath);
    symlinkSync(targetPath, candidatePath);
    await assert.rejects(importApprovedPilotAssets({ rootDir, ids: [PILOT_ASSETS[0].id] }), /symbolic link/u);
    assertNoImportedFiles(rootDir);
  });
});

test('partial import, idempotent retry, and full pilot import preserve hashes and provenance', async () => {
  await withImportFixture(async ({ rootDir, baselineApproved, baselinePlanned }) => {
    const pilotPath = join(rootDir, 'data/content/pilot-assets-v1.json');
    const pilot = readJson(pilotPath);
    for (const asset of pilot.assets) setOwnerDecision(asset, 'approved');
    writeJson(pilotPath, pilot);

    const firstIds = PILOT_ASSETS.slice(0, 2).map(({ id }) => id);
    const firstImport = await importApprovedPilotAssets({ rootDir, ids: firstIds });
    assert.deepEqual(firstImport, { imported: firstIds, alreadyImported: [] });
    let production = readJson(join(rootDir, 'data/content/assets-v1.json'));
    assert.equal(production.assets.filter(({ status }) => status === 'approved').length, baselineApproved + 2);
    assert.equal(production.assets.filter(({ status }) => status === 'planned').length, baselinePlanned - 2);
    for (const id of firstIds) {
      const row = production.assets.find((asset) => asset.id === id);
      const pilotAsset = pilot.assets.find((asset) => asset.id === id);
      assert.equal(row.sha256, pilotAsset.productionCandidate.sha256);
      assert.equal(hash(readFileSync(join(rootDir, 'app/public', row.path))), row.sha256);
      assert.equal(row.provenance.reviewer, pilotAsset.ownerReview.reviewer);
      assert.equal(row.provenance.reviewedAt, pilotAsset.ownerReview.reviewedAt);
    }
    assert.deepEqual(await importApprovedPilotAssets({ rootDir, ids: firstIds }), { imported: [], alreadyImported: firstIds });

    const allIds = PILOT_ASSETS.map(({ id }) => id);
    const fullImport = await importApprovedPilotAssets({ rootDir, ids: allIds });
    assert.deepEqual(fullImport, { imported: allIds.slice(2), alreadyImported: firstIds });
    production = readJson(join(rootDir, 'data/content/assets-v1.json'));
    assert.equal(production.assets.filter(({ status }) => status === 'approved').length, baselineApproved + 8);
    assert.equal(production.assets.filter(({ status }) => status === 'planned').length, baselinePlanned - 8);
    for (const asset of pilot.assets) {
      const row = production.assets.find(({ id }) => id === asset.id);
      const bytes = readFileSync(join(rootDir, 'app/public', row.path));
      assert.equal(row.status, 'approved');
      assert.equal(row.sha256, asset.productionCandidate.sha256);
      assert.equal(hash(bytes), row.sha256);
      assert.deepEqual(bytes, readFileSync(join(rootDir, asset.productionCandidate.path)));
      assert.equal(row.provenance.referenceId, asset.provenance.outputId);
      assert.equal(row.provenance.reviewer, asset.ownerReview.reviewer);
      assert.equal(row.provenance.reviewedAt, asset.ownerReview.reviewedAt);
    }
    const validationSummary = await validateContent({
      catalog: readJson(join(rootDir, 'data/content/starter-v1.json')),
      manifest: production,
      pronunciationEvidence: readJson(join(repositoryRoot, 'data/content/pronunciation-evidence-v2.json')),
      rootDir,
      mode: 'draft',
    });
    assert.equal(validationSummary.approvedAssetCount, baselineApproved + 8);
    assert.equal(validationSummary.plannedAssetCount, baselinePlanned - 8);
  });
});

test('reprocessing is idempotent and preserves owner review/check results; changed source needs a new pilot revision', async () => {
  const rootDir = mkdtempSync(join(tmpdir(), 'englishwords-pilot-prepare-'));
  try {
    mkdirSync(join(rootDir, 'data/content'), { recursive: true });
    mkdirSync(join(rootDir, 'assets/pilot/v1/source'), { recursive: true });
    copyFileSync(join(repositoryRoot, 'data/content/assets-v1.json'), join(rootDir, 'data/content/assets-v1.json'));
    const definition = PILOT_ASSETS[0];
    const sourcePath = `assets/pilot/v1/source/${definition.id}.png`;
    copyFileSync(join(repositoryRoot, sourcePath), join(rootDir, sourcePath));

    const first = await preparePilotAssets({ rootDir, assets: [definition] });
    const pilotPath = join(rootDir, 'data/content/pilot-assets-v1.json');
    const manifest = readJson(pilotPath);
    const asset = manifest.assets[0];
    asset.ownerReview = {
      status: 'approved',
      reviewedFilePath: asset.productionCandidate.path,
      reviewedFileSha256: asset.productionCandidate.sha256,
      reviewer: 'synthetic fixture reviewer',
      reviewedAt: '2026-12-15T12:00:00Z',
      notes: 'Тестовая отметка; не является реальным решением владельца.',
    };
    asset.status = 'approved';
    asset.checks.visualBrief = { status: 'reviewed', notes: 'Синтетическая проверка сохранения.' };
    asset.checks.background.ownerNotes = 'Историческая запись проверки для теста.';
    writeJson(pilotPath, manifest);
    const masterPath = join(rootDir, asset.master.path);
    const candidatePath = join(rootDir, asset.productionCandidate.path);
    const snapshots = {
      manifest: readFileSync(pilotPath),
      master: readFileSync(masterPath),
      candidate: readFileSync(candidatePath),
      firstManifest: first,
    };

    const repeated = await preparePilotAssets({ rootDir, assets: [definition] });
    assert.deepEqual(repeated, JSON.parse(snapshots.manifest.toString('utf8')));
    assert.deepEqual(readFileSync(pilotPath), snapshots.manifest);
    assert.deepEqual(readFileSync(masterPath), snapshots.master);
    assert.deepEqual(readFileSync(candidatePath), snapshots.candidate);

    copyFileSync(join(repositoryRoot, `assets/pilot/v1/source/${PILOT_ASSETS[1].id}.png`), join(rootDir, sourcePath));
    await assert.rejects(preparePilotAssets({ rootDir, assets: [definition] }), /source\/master\/WebP SHA-256 changed/u);
    assert.deepEqual(readFileSync(pilotPath), snapshots.manifest);
    assert.deepEqual(readFileSync(masterPath), snapshots.master);
    assert.deepEqual(readFileSync(candidatePath), snapshots.candidate);
    assert.equal(readdirSync(join(rootDir, 'assets/pilot/v1')).some((name) => name.startsWith('.staging-')), false);
  } finally {
    rmSync(rootDir, { recursive: true, force: true });
  }
});
