import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import {
  B13_CANDIDATE_SHA256,
  B13_IDS,
  B13_OWNER_DECISION_AT,
  B13_OWNER_DECISION_DOCUMENT,
  B13_OWNER_HEAD,
  B13_REVIEW_DOCUMENT,
  B13_REVIEW_HEAD,
  validateB13Lifecycle,
} from '../assets/batches/B13/v1/b13-lifecycle.mjs';

const root = resolve(new URL('..', import.meta.url).pathname);
const originalBatch = JSON.parse(readFileSync(resolve(root, 'assets/batches/B13/v1/manifest.json'), 'utf8'));
const productionAtB13Import = JSON.parse(readFileSync(resolve(root, 'assets/batches/B14/v1/qa/pre-b14-production-manifest.json'), 'utf8'));
const originalBaseline = JSON.parse(readFileSync(resolve(root, 'assets/batches/B13/v1/qa/pre-b13-production-manifest.json'), 'utf8'));

function makeFixture(imported = false) {
  const manifest = structuredClone(originalBatch);
  const baselineManifest = structuredClone(originalBaseline);
  const productionManifest = structuredClone(productionAtB13Import);
  const decisions = B13_IDS.map((id) => ({ id, webpSha256: B13_CANDIDATE_SHA256[id] }));

  manifest.independentReview = {
    status: 'accepted', reviewer: 'ChatGPT', reviewedHead: B13_REVIEW_HEAD,
    reviewDocument: B13_REVIEW_DOCUMENT, reviewedAt: '2026-12-19T11:42:32Z', candidates: structuredClone(decisions),
  };
  manifest.staticOwnerDecision = {
    status: 'approved', reviewer: 'Владелец проекта', approvedAt: B13_OWNER_DECISION_AT,
    approvedHead: B13_OWNER_HEAD, decisionDocument: B13_OWNER_DECISION_DOCUMENT,
    approvedCandidateCount: B13_IDS.length, candidates: structuredClone(decisions),
  };
  manifest.summary.independentReview = 'accepted';
  manifest.summary.ownerApprovalRequired = false;
  manifest.summary.ownerApprovalStatus = 'approved';
  manifest.summary.importStatus = imported ? 'imported' : 'not-imported';
  manifest.summary.productionApproved = imported ? 141 : 132;
  manifest.summary.productionPlanned = imported ? 9 : 18;
  manifest.summary.newlyApproved = imported ? 9 : 0;
  manifest.summary.previousApprovedUnchanged = 132;

  const publicAssetSha256 = Object.fromEntries(B13_IDS.map((id) => [id, imported ? B13_CANDIDATE_SHA256[id] : null]));
  if (!imported) {
    for (const id of B13_IDS) {
      const row = productionManifest.assets.find((asset) => asset.id === id);
      row.status = 'planned';
      row.sha256 = null;
      row.provenance = null;
    }
  }
  for (const candidate of manifest.candidates) {
    candidate.status = 'approved-by-owner';
    candidate.ownerReview = {
      status: 'approved', reviewer: 'Владелец проекта', reviewedAt: B13_OWNER_DECISION_AT,
      reviewedFilePath: candidate.assets.reviewWebp.path,
      reviewedFileSha256: B13_CANDIDATE_SHA256[candidate.id],
      decisionDocument: B13_OWNER_DECISION_DOCUMENT,
    };
    if (imported) {
      const row = productionManifest.assets.find((asset) => asset.id === candidate.id);
      row.status = 'approved';
      row.sha256 = B13_CANDIDATE_SHA256[candidate.id];
      row.provenance = { reviewer: 'Владелец проекта', reviewedAt: B13_OWNER_DECISION_AT };
    }
  }
  return { manifest, productionManifest, baselineManifest, publicAssetSha256 };
}

test('B13 lifecycle verifier accepts the SHA-approved pre-import state', () => {
  const state = makeFixture(false);
  assert.deepEqual(validateB13Lifecycle(state), {
    importStatus: 'not-imported',
    productionManifest: { entries: 150, approved: 132, planned: 18 },
    productionCandidates: [],
  });
});

test('B13 lifecycle verifier accepts exact imported bytes and production rows', () => {
  const result = validateB13Lifecycle(makeFixture(true));
  assert.equal(result.importStatus, 'imported');
  assert.deepEqual(result.productionManifest, { entries: 150, approved: 141, planned: 9 });
  assert.equal(result.productionCandidates.length, 9);
  assert.ok(result.productionCandidates.every((candidate) => candidate.matches));
});

test('B13 lifecycle verifier rejects unapproved review and owner records', () => {
  const pendingReview = makeFixture(false);
  pendingReview.manifest.independentReview.status = 'pending';
  assert.throws(() => validateB13Lifecycle(pendingReview), /independent Review is not accepted/u);

  const unapprovedOwner = makeFixture(false);
  unapprovedOwner.manifest.candidates[0].ownerReview.status = 'pending';
  assert.throws(() => validateB13Lifecycle(unapprovedOwner), /owner decision is not approved/u);
});

test('B13 lifecycle verifier rejects a substituted approved WebP SHA', () => {
  const state = makeFixture(false);
  state.manifest.candidates[0].assets.reviewWebp.sha256 = 'f'.repeat(64);
  assert.throws(() => validateB13Lifecycle(state), /differs from the approved Review/u);
});

test('B13 lifecycle verifier rejects tampered imported public bytes', () => {
  const state = makeFixture(true);
  state.publicAssetSha256['ew-0131'] = 'f'.repeat(64);
  assert.throws(() => validateB13Lifecycle(state), /imported public bytes differ from its approval/u);
});

test('B13 lifecycle verifier permits later approval of a previously planned B14 row', () => {
  const state = makeFixture(true);
  const b14 = state.productionManifest.assets.find((asset) => asset.id === 'ew-0141');
  b14.status = 'approved';
  b14.sha256 = 'a'.repeat(64);
  b14.provenance = { reviewer: 'Владелец проекта' };
  const result = validateB13Lifecycle(state);
  assert.deepEqual(result.productionManifest, { entries: 150, approved: 142, planned: 8 });
  assert.equal(result.importStatus, 'imported');
});

test('B13 lifecycle verifier rejects a partially imported batch', () => {
  const state = makeFixture(true);
  const row = state.productionManifest.assets.find((asset) => asset.id === 'ew-0132');
  row.status = 'planned';
  row.sha256 = null;
  row.provenance = null;
  state.publicAssetSha256['ew-0132'] = null;
  assert.throws(() => validateB13Lifecycle(state), /production state is inconsistent/u);
});
