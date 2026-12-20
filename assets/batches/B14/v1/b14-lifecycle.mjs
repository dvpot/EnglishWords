import { isDeepStrictEqual } from 'node:util';

export const B14_CANDIDATE_SHA256 = Object.freeze({
  'ew-0141': '43ec92ac21c6215d4290ca74641a9920aa9c8c9ea417914e7873c7d4ea03990b',
  'ew-0142': '512b85ecd3d6b7d9710fbe5d336abde4f6cabe0d49a13081edb5e110cdf41742',
  'ew-0144': 'd6fe5a6ba9d83fd0dfde21da0cf9c67992bb5279c5f081cfe9c02248a444d3d3',
  'ew-0145': 'cbaf31460b0f132335cc14925e9e3f7ebd21ad63c60a5c290a2adf6fb1bdddbb',
  'ew-0146': 'ec594bb5154f1ac4ebe0ce4c63598a68901bd0f7ed20fe210e068a7ea2c06950',
  'ew-0147': '769f28858e5d6518c548fed86701a6f118d3aa5dad4304d6d39070e8f9b506b9',
  'ew-0148': '4a842756543ae88ed70c203b787dc2af86d63f97236d57cd1c3127420e6413fe',
  'ew-0149': '3a2c2315c7471cf29c3d070174b022653f00138e6cdee9ba34e12c0e0449a9ca',
  'ew-0150': '975e9c4ffaa8535613f1cdd8bf1f5d30afe71c70e4dc3d8cbd38da3c358fdbdc',
});

export const B14_IDS = Object.freeze(Object.keys(B14_CANDIDATE_SHA256));
export const B14_REVIEW_HEAD = 'd7009410b5e29de9a1b5eb508ddf5471d0cb0f72';
export const B14_OWNER_DECISION_AT = '2026-12-20T17:50:36Z';
export const B14_OWNER_DECISION_DOCUMENT = 'docs/content/B14_OWNER_DECISION.md';
export const B14_REVIEW_DOCUMENT = 'codex/reviews/002b-b14-static-review.md';

const APPROVED_OWNER = 'Владелец проекта';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function expectedDecisionRows(rows, label) {
  assert(Array.isArray(rows), `${label} must contain a candidate list`);
  assert(rows.length === B14_IDS.length, `${label} must cover all nine B14 candidates`);
  const byId = new Map(rows.map((row) => [row.id, row.webpSha256]));
  assert(byId.size === B14_IDS.length, `${label} contains duplicate candidate IDs`);
  for (const id of B14_IDS) {
    assert(byId.get(id) === B14_CANDIDATE_SHA256[id], `${label} SHA-256 is not approved for ${id}`);
  }
}

/** Validate the immutable B14 Review/owner decisions and pre/post-import production state. */
export function validateB14Lifecycle({ manifest, productionManifest, baselineManifest, publicAssetSha256 }) {
  assert(manifest?.batchId === 'B14' && String(manifest.revision) === '1', 'B14 manifest identity is invalid');
  assert(Array.isArray(manifest.candidates) && manifest.candidates.length === B14_IDS.length, 'B14 candidate count is invalid');
  assert(Array.isArray(productionManifest?.assets) && Array.isArray(baselineManifest?.assets), 'Production manifest is invalid');
  assert(typeof publicAssetSha256 === 'object' && publicAssetSha256 !== null, 'B14 public asset SHA map is required');

  const candidateById = new Map(manifest.candidates.map((candidate) => [candidate.id, candidate]));
  assert(candidateById.size === B14_IDS.length, 'B14 candidate IDs contain duplicates');
  assert(manifest.candidates.every((candidate, index) => candidate.id === B14_IDS[index]), 'B14 candidate IDs or order changed');
  for (const id of B14_IDS) {
    const candidate = candidateById.get(id);
    const expectedSha256 = B14_CANDIDATE_SHA256[id];
    assert(candidate.status === 'approved-by-owner', `${id} is not SHA-bound owner-approved`);
    assert(candidate.assets?.reviewWebp?.sha256 === expectedSha256, `${id} manifest WebP SHA-256 differs from the approved Review`);
    assert(candidate.ownerReview?.status === 'approved', `${id} owner decision is not approved`);
    assert(candidate.ownerReview.reviewer === APPROVED_OWNER, `${id} owner reviewer is invalid`);
    assert(candidate.ownerReview.reviewedAt === B14_OWNER_DECISION_AT, `${id} owner decision timestamp is invalid`);
    assert(candidate.ownerReview.reviewedFilePath === candidate.assets.reviewWebp.path, `${id} owner decision path is not bound to its WebP`);
    assert(candidate.ownerReview.reviewedFileSha256 === expectedSha256, `${id} owner decision SHA-256 differs from the approved Review`);
    assert(candidate.ownerReview.decisionDocument === B14_OWNER_DECISION_DOCUMENT, `${id} owner decision document is invalid`);
  }

  const review = manifest.independentReview;
  assert(review?.status === 'accepted' && review.reviewer === 'ChatGPT', 'B14 independent Review is not accepted');
  assert(review.reviewedHead === B14_REVIEW_HEAD, 'B14 independent Review HEAD is invalid');
  assert(review.reviewDocument === B14_REVIEW_DOCUMENT, 'B14 independent Review document is invalid');
  expectedDecisionRows(review.candidates, 'B14 independent Review');

  const owner = manifest.staticOwnerDecision;
  assert(owner?.status === 'approved' && owner.reviewer === APPROVED_OWNER, 'B14 owner decision is not registered');
  assert(owner.approvedAt === B14_OWNER_DECISION_AT, 'B14 owner decision timestamp is invalid');
  assert(owner.approvedHead === B14_REVIEW_HEAD, 'B14 owner decision HEAD is invalid');
  assert(owner.decisionDocument === B14_OWNER_DECISION_DOCUMENT, 'B14 owner decision document is invalid');
  assert(owner.approvedCandidateCount === B14_IDS.length, 'B14 owner decision must approve nine candidates');
  expectedDecisionRows(owner.candidates, 'B14 owner decision');

  const baselineRows = baselineManifest.assets;
  const liveRows = productionManifest.assets;
  assert(baselineRows.length === 150 && liveRows.length === baselineRows.length, 'Production manifest ID inventory changed');
  const baselineById = new Map(baselineRows.map((asset) => [asset.id, asset]));
  const liveById = new Map(liveRows.map((asset) => [asset.id, asset]));
  assert(baselineById.size === baselineRows.length && liveById.size === liveRows.length, 'Production manifest contains duplicate IDs');
  assert(baselineRows.every((asset, index) => liveRows[index]?.id === asset.id), 'Production manifest ID order changed');

  const originalApproved = baselineRows.filter((asset) => asset.status === 'approved');
  assert(originalApproved.length === 141, 'Immutable production baseline must contain 141 approved rows');
  for (const asset of originalApproved) {
    assert(isDeepStrictEqual(liveById.get(asset.id), asset), `Previously approved production row changed: ${asset.id}`);
  }

  const baselinePlannedIds = baselineRows.filter((asset) => asset.status === 'planned').map((asset) => asset.id);
  assert(baselinePlannedIds.length === B14_IDS.length, 'Immutable production baseline must contain nine planned rows');
  assert(B14_IDS.every((id) => baselinePlannedIds.includes(id)), 'B14 candidates do not match the original planned rows');
  const importStatus = manifest.summary?.importStatus;
  assert(importStatus === 'not-imported' || importStatus === 'imported', `Unknown B14 import status: ${importStatus}`);

  let approvedCount = 0;
  let plannedCount = 0;
  const productionCandidates = [];
  for (const baselineAsset of baselineRows) {
    const current = liveById.get(baselineAsset.id);
    assert(current && current.path === baselineAsset.path && current.width === baselineAsset.width
      && current.height === baselineAsset.height && current.format === baselineAsset.format,
    `Production row identity changed: ${baselineAsset.id}`);

    if (B14_IDS.includes(baselineAsset.id)) {
      const expectedSha256 = B14_CANDIDATE_SHA256[baselineAsset.id];
      assert(current.status === (importStatus === 'imported' ? 'approved' : 'planned'),
        `${baselineAsset.id} production state is inconsistent with B14 import status`);
      if (importStatus === 'imported') {
        assert(current.sha256 === expectedSha256, `${baselineAsset.id} production SHA-256 differs from its approval`);
        assert(current.provenance && typeof current.provenance === 'object', `${baselineAsset.id} imported row has no provenance`);
        assert(publicAssetSha256[baselineAsset.id] === expectedSha256,
          `${baselineAsset.id} imported public bytes differ from the approved Review`);
        productionCandidates.push({ id: baselineAsset.id, path: `app/public/${current.path}`,
          sha256: publicAssetSha256[baselineAsset.id], matches: true });
      } else {
        assert(current.sha256 === null && current.provenance === null, `${baselineAsset.id} planned row contains approval data`);
        assert(publicAssetSha256[baselineAsset.id] === null, `${baselineAsset.id} has a public file before import`);
      }
    } else {
      assert(isDeepStrictEqual(current, baselineAsset), `Previously approved production row changed: ${baselineAsset.id}`);
    }

    if (current.status === 'approved') approvedCount += 1;
    else if (current.status === 'planned') plannedCount += 1;
    else throw new Error(`Unknown production status for ${current.id}: ${current.status}`);
  }

  const expectedApproved = importStatus === 'imported' ? 150 : 141;
  const expectedPlanned = importStatus === 'imported' ? 0 : 9;
  assert(approvedCount === expectedApproved && plannedCount === expectedPlanned, 'Production counts do not match B14 lifecycle state');
  assert(manifest.status === (importStatus === 'imported' ? 'imported' : 'owner-approved-awaiting-import'), 'B14 manifest status is inconsistent with its lifecycle');
  assert(manifest.productionState?.approved === expectedApproved && manifest.productionState?.planned === expectedPlanned
    && manifest.productionState?.b14Imported === (importStatus === 'imported'), 'B14 productionState checkpoint is invalid');
  assert(manifest.summary.productionApproved === expectedApproved && manifest.summary.productionPlanned === expectedPlanned,
    'B14 recorded production counts are invalid');
  assert(manifest.summary.newlyApproved === (importStatus === 'imported' ? B14_IDS.length : 0), 'B14 recorded import count is invalid');
  assert(manifest.summary.previousApprovedUnchanged === 141, 'B14 must preserve all 141 previously approved rows');
  assert(manifest.summary.ownerApprovalStatus === 'approved' && manifest.summary.independentReview === 'accepted'
    && manifest.summary.animationCandidates === 0, 'B14 approval or animation checkpoint is invalid');

  return {
    importStatus,
    productionManifest: { entries: liveRows.length, approved: approvedCount, planned: plannedCount },
    productionCandidates,
  };
}
