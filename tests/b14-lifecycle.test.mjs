import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(new URL('..', import.meta.url).pathname);
const reviewedHead = 'd7009410b5e29de9a1b5eb508ddf5471d0cb0f72';
const ownerDecisionAt = '2026-12-20T17:50:36Z';
const ownerDecisionDocument = 'docs/content/B14_OWNER_DECISION.md';
const reviewDocument = 'codex/reviews/002b-b14-static-review.md';
const approvedSha256 = {
  'ew-0141': '43ec92ac21c6215d4290ca74641a9920aa9c8c9ea417914e7873c7d4ea03990b',
  'ew-0142': '512b85ecd3d6b7d9710fbe5d336abde4f6cabe0d49a13081edb5e110cdf41742',
  'ew-0144': 'd6fe5a6ba9d83fd0dfde21da0cf9c67992bb5279c5f081cfe9c02248a444d3d3',
  'ew-0145': 'cbaf31460b0f132335cc14925e9e3f7ebd21ad63c60a5c290a2adf6fb1bdddbb',
  'ew-0146': 'ec594bb5154f1ac4ebe0ce4c63598a68901bd0f7ed20fe210e068a7ea2c06950',
  'ew-0147': '769f28858e5d6518c548fed86701a6f118d3aa5dad4304d6d39070e8f9b506b9',
  'ew-0148': '4a842756543ae88ed70c203b787dc2af86d63f97236d57cd1c3127420e6413fe',
  'ew-0149': '3a2c2315c7471cf29c3d070174b022653f00138e6cdee9ba34e12c0e0449a9ca',
  'ew-0150': '975e9c4ffaa8535613f1cdd8bf1f5d30afe71c70e4dc3d8cbd38da3c358fdbdc',
};

const lifecycleModule = await import('../assets/batches/B14/v1/b14-lifecycle.mjs').catch(() => null);
const originalManifest = JSON.parse(readFileSync(resolve(root, 'assets/batches/B14/v1/manifest.json'), 'utf8'));
const baselineManifest = JSON.parse(readFileSync(resolve(root, 'assets/batches/B14/v1/qa/pre-b14-production-manifest.json'), 'utf8'));

function approvedManifest(importStatus) {
  const manifest = structuredClone(originalManifest);
  const candidateRows = Object.entries(approvedSha256).map(([id, webpSha256]) => ({ id, webpSha256 }));
  manifest.status = importStatus === 'imported' ? 'imported' : 'owner-approved-awaiting-import';
  manifest.independentReview = {
    status: 'accepted',
    reviewer: 'ChatGPT',
    reviewedHead,
    reviewDocument,
    candidates: candidateRows,
  };
  manifest.staticOwnerDecision = {
    status: 'approved',
    reviewer: 'Владелец проекта',
    approvedAt: ownerDecisionAt,
    approvedHead: reviewedHead,
    decisionDocument: ownerDecisionDocument,
    approvedCandidateCount: candidateRows.length,
    candidates: candidateRows,
  };
  manifest.summary.importStatus = importStatus;
  manifest.summary.productionApproved = importStatus === 'imported' ? 150 : 141;
  manifest.summary.productionPlanned = importStatus === 'imported' ? 0 : 9;
  manifest.summary.newlyApproved = importStatus === 'imported' ? 9 : 0;
  manifest.summary.previousApprovedUnchanged = 141;
  manifest.summary.ownerApprovalStatus = 'approved';
  manifest.summary.independentReview = 'accepted';
  manifest.productionState = {
    approved: importStatus === 'imported' ? 150 : 141,
    planned: importStatus === 'imported' ? 0 : 9,
    b14Imported: importStatus === 'imported',
  };
  manifest.candidates = manifest.candidates.map((candidate) => ({
    ...candidate,
    status: 'approved-by-owner',
    ownerReview: {
      status: 'approved',
      reviewedFilePath: candidate.reviewWebpPath,
      reviewedFileSha256: approvedSha256[candidate.id],
      reviewer: 'Владелец проекта',
      reviewedAt: ownerDecisionAt,
      decisionDocument: ownerDecisionDocument,
      notes: 'Утверждено по SHA из независимого Review B14 v1.',
    },
  }));
  return manifest;
}

function productionManifest(importedIds = []) {
  const manifest = structuredClone(baselineManifest);
  for (const id of importedIds) {
    const row = manifest.assets.find((asset) => asset.id === id);
    row.status = 'approved';
    row.sha256 = approvedSha256[id];
    row.provenance = { reviewer: 'Владелец проекта', reviewedAt: ownerDecisionAt };
  }
  return manifest;
}

function publicSha256(importedIds = []) {
  return Object.fromEntries(Object.keys(approvedSha256).map((id) => [id, importedIds.includes(id) ? approvedSha256[id] : null]));
}

test('B14 lifecycle validator accepts owner-approved candidates before import', () => {
  assert.equal(typeof lifecycleModule?.validateB14Lifecycle, 'function', 'B14 must expose a lifecycle validator');
  const result = lifecycleModule.validateB14Lifecycle({
    manifest: approvedManifest('not-imported'),
    productionManifest: productionManifest(),
    baselineManifest,
    publicAssetSha256: publicSha256(),
  });
  assert.deepEqual(result.productionManifest, { entries: 150, approved: 141, planned: 9 });
  assert.equal(result.importStatus, 'not-imported');
});

test('B14 lifecycle validator accepts the complete idempotent post-import state', () => {
  assert.equal(typeof lifecycleModule?.validateB14Lifecycle, 'function', 'B14 must expose a lifecycle validator');
  const ids = Object.keys(approvedSha256);
  const result = lifecycleModule.validateB14Lifecycle({
    manifest: approvedManifest('imported'),
    productionManifest: productionManifest(ids),
    baselineManifest,
    publicAssetSha256: publicSha256(ids),
  });
  assert.deepEqual(result.productionManifest, { entries: 150, approved: 150, planned: 0 });
  assert.equal(result.productionCandidates.length, 9);
  assert.ok(result.productionCandidates.every((candidate) => candidate.matches));
});

test('B14 post-import lifecycle rejects any change to a previously approved production row', () => {
  assert.equal(typeof lifecycleModule?.validateB14Lifecycle, 'function', 'B14 must expose a lifecycle validator');
  const production = productionManifest(Object.keys(approvedSha256));
  production.assets.find((asset) => asset.status === 'approved' && !approvedSha256[asset.id]).sha256 = '0'.repeat(64);
  assert.throws(() => lifecycleModule.validateB14Lifecycle({
    manifest: approvedManifest('imported'),
    productionManifest: production,
    baselineManifest,
    publicAssetSha256: publicSha256(Object.keys(approvedSha256)),
  }), /Previously approved production row changed/u);
});

test('B14 lifecycle rejects a partial import that claims completion', () => {
  assert.equal(typeof lifecycleModule?.validateB14Lifecycle, 'function', 'B14 must expose a lifecycle validator');
  const ids = Object.keys(approvedSha256);
  const importedIds = ids.slice(0, -1);
  assert.throws(() => lifecycleModule.validateB14Lifecycle({
    manifest: approvedManifest('imported'),
    productionManifest: productionManifest(importedIds),
    baselineManifest,
    publicAssetSha256: publicSha256(importedIds),
  }), /production state is inconsistent/u);
});
