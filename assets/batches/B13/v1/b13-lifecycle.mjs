import { isDeepStrictEqual } from 'node:util';

export const B13_CANDIDATE_SHA256 = Object.freeze({
  'ew-0131': '0446ea998fdc04c5bf6d5982e1127987d46be64c4c11fe38187afcc93617c494',
  'ew-0132': 'bf1c95ec20131808d8c17675ce217d9e709e669d7454c81161b940a860061368',
  'ew-0134': '8cc7f89c8920b548709fc5452cd3e6b26bed3d5435c82378b30e1e243e2fc399',
  'ew-0135': 'ca63ef69f70eee3bf66c2abace5b890659d15884667660b81b4ac9a94e1f499c',
  'ew-0136': '087449bd929cdcf1aa88f407be1e327fb7a5f96ba0652c311b69f8702548a184',
  'ew-0137': '6cc7d5f22be2ef659f74d1427c7a2576de788c8341201ef4d926f55468ca1dbe',
  'ew-0138': 'de7f1d5c31ad7e944a5e24126ddfeca58e5faad28d5c6f6acbfc096e09d42923',
  'ew-0139': '5fa9d969b1d88daae06ec76b6600b131c23ed037a42d7d74f52ce9a9906a5734',
  'ew-0140': '6580b483f9282d87f9f1a920f3afd0f22b6e51feef07afeae1d090c86483e0c3',
});

export const B13_IDS = Object.freeze(Object.keys(B13_CANDIDATE_SHA256));
export const B13_REVIEW_HEAD = 'f981a28b1be976423cc1ce786d603231c21fc0ea';
export const B13_OWNER_HEAD = '2db8123acdf4420f2ad9d7dd084a0dcdf0d0c46c';
export const B13_OWNER_DECISION_AT = '2026-12-19T12:08:26Z';
export const B13_OWNER_DECISION_DOCUMENT = 'docs/content/B13_OWNER_DECISION.md';
export const B13_REVIEW_DOCUMENT = 'codex/reviews/002b-b13-static-review.md';

const HASH_PATTERN = /^[a-f0-9]{64}$/u;
const APPROVED_OWNER = 'Владелец проекта';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function expectedDecisionRows(rows, label) {
  assert(Array.isArray(rows), `${label} must contain a candidate list`);
  assert(rows.length === B13_IDS.length, `${label} must cover all nine B13 candidates`);
  const byId = new Map(rows.map((row) => [row.id, row.webpSha256]));
  assert(byId.size === B13_IDS.length, `${label} contains duplicate candidate IDs`);
  for (const id of B13_IDS) {
    assert(byId.get(id) === B13_CANDIDATE_SHA256[id], `${label} SHA-256 is not approved for ${id}`);
  }
}

/** Validate the immutable B13 approval and its pre/post import production state. */
export function validateB13Lifecycle({ manifest, productionManifest, baselineManifest, publicAssetSha256 }) {
  assert(manifest?.batchId === 'B13' && String(manifest.revision) === '1', 'B13 manifest identity is invalid');
  assert(Array.isArray(manifest.candidates) && manifest.candidates.length === B13_IDS.length, 'B13 candidate count is invalid');
  assert(Array.isArray(productionManifest?.assets) && Array.isArray(baselineManifest?.assets), 'Production manifest is invalid');
  assert(typeof publicAssetSha256 === 'object' && publicAssetSha256 !== null, 'B13 public asset SHA map is required');

  const candidateById = new Map(manifest.candidates.map((candidate) => [candidate.id, candidate]));
  assert(candidateById.size === B13_IDS.length, 'B13 candidate IDs contain duplicates');
  for (const id of B13_IDS) {
    const candidate = candidateById.get(id);
    const expectedSha256 = B13_CANDIDATE_SHA256[id];
    assert(candidate, `B13 candidate is missing: ${id}`);
    assert(candidate.status === 'approved-by-owner', `${id} is not SHA-bound owner-approved`);
    assert(candidate.assets?.reviewWebp?.sha256 === expectedSha256, `${id} manifest WebP SHA-256 differs from the approved Review`);
    assert(candidate.ownerReview?.status === 'approved', `${id} owner decision is not approved`);
    assert(candidate.ownerReview.reviewer === APPROVED_OWNER, `${id} owner reviewer is invalid`);
    assert(candidate.ownerReview.reviewedAt === B13_OWNER_DECISION_AT, `${id} owner decision timestamp is invalid`);
    assert(candidate.ownerReview.reviewedFilePath === candidate.assets.reviewWebp.path, `${id} owner decision path is not bound to its WebP`);
    assert(candidate.ownerReview.reviewedFileSha256 === expectedSha256, `${id} owner decision SHA-256 differs from the approved Review`);
    assert(candidate.ownerReview.decisionDocument === B13_OWNER_DECISION_DOCUMENT, `${id} owner decision document is invalid`);
  }

  const review = manifest.independentReview;
  assert(review?.status === 'accepted' && review.reviewer === 'ChatGPT', 'B13 independent Review is not accepted');
  assert(review.reviewedHead === B13_REVIEW_HEAD, 'B13 independent Review HEAD is invalid');
  assert(review.reviewDocument === B13_REVIEW_DOCUMENT, 'B13 independent Review document is invalid');
  expectedDecisionRows(review.candidates, 'B13 independent Review');

  const owner = manifest.staticOwnerDecision;
  assert(owner?.status === 'approved' && owner.reviewer === APPROVED_OWNER, 'B13 owner decision is not registered');
  assert(owner.approvedAt === B13_OWNER_DECISION_AT, 'B13 owner decision timestamp is invalid');
  assert(owner.approvedHead === B13_OWNER_HEAD, 'B13 owner decision HEAD is invalid');
  assert(owner.decisionDocument === B13_OWNER_DECISION_DOCUMENT, 'B13 owner decision document is invalid');
  assert(owner.approvedCandidateCount === B13_IDS.length, 'B13 owner decision must approve nine candidates');
  expectedDecisionRows(owner.candidates, 'B13 owner decision');

  const baselineRows = baselineManifest.assets;
  const liveRows = productionManifest.assets;
  assert(baselineRows.length === 150 && liveRows.length === baselineRows.length, 'Production manifest ID inventory changed');
  const baselineById = new Map(baselineRows.map((asset) => [asset.id, asset]));
  const liveById = new Map(liveRows.map((asset) => [asset.id, asset]));
  assert(baselineById.size === baselineRows.length && liveById.size === liveRows.length, 'Production manifest contains duplicate IDs');
  assert(baselineRows.every((asset, index) => liveRows[index]?.id === asset.id), 'Production manifest ID order changed');

  const originalApproved = baselineRows.filter((asset) => asset.status === 'approved');
  assert(originalApproved.length === 132, 'Immutable production baseline must contain 132 approved rows');
  for (const asset of originalApproved) {
    assert(isDeepStrictEqual(liveById.get(asset.id), asset), `Previously approved production row changed: ${asset.id}`);
  }

  const baselinePlannedIds = baselineRows.filter((asset) => asset.status === 'planned').map((asset) => asset.id);
  assert(baselinePlannedIds.length === 18, 'Immutable production baseline must contain 18 planned rows');
  const b13PlannedIds = baselinePlannedIds.filter((id) => B13_IDS.includes(id));
  assert(b13PlannedIds.length === B13_IDS.length, 'B13 candidates do not match the original planned rows');
  const importStatus = manifest.summary?.importStatus;
  assert(importStatus === 'not-imported' || importStatus === 'imported', `Unknown B13 import status: ${importStatus}`);

  let approvedCount = 0;
  let plannedCount = 0;
  const productionCandidates = [];
  for (const baselineAsset of baselineRows) {
    const current = liveById.get(baselineAsset.id);
    assert(current && current.path === baselineAsset.path && current.width === baselineAsset.width
      && current.height === baselineAsset.height && current.format === baselineAsset.format,
    `Production row identity changed: ${baselineAsset.id}`);

    if (B13_IDS.includes(baselineAsset.id)) {
      const expectedSha256 = B13_CANDIDATE_SHA256[baselineAsset.id];
      assert(current.status === (importStatus === 'imported' ? 'approved' : 'planned'),
        `${baselineAsset.id} production state is inconsistent with B13 import status`);
      if (importStatus === 'imported') {
        assert(current.sha256 === expectedSha256, `${baselineAsset.id} production SHA-256 differs from its approval`);
        assert(publicAssetSha256[baselineAsset.id] === expectedSha256, `${baselineAsset.id} imported public bytes differ from its approval`);
        productionCandidates.push({ id: baselineAsset.id, path: `app/public/${current.path}`, sha256: publicAssetSha256[baselineAsset.id], matches: true });
      } else {
        assert(current.sha256 === null && current.provenance === null, `${baselineAsset.id} planned row contains approval data`);
        assert(publicAssetSha256[baselineAsset.id] === null, `${baselineAsset.id} has a public file before import`);
      }
    } else if (baselineAsset.status === 'planned') {
      assert(current.status === 'planned' || current.status === 'approved', `Unexpected production status for ${baselineAsset.id}`);
      if (current.status === 'planned') {
        assert(current.sha256 === null && current.provenance === null, `${baselineAsset.id} planned row contains approval data`);
      } else {
        assert(HASH_PATTERN.test(current.sha256 ?? '') && current.provenance && typeof current.provenance === 'object',
          `${baselineAsset.id} approved row lacks SHA/provenance`);
      }
    } else {
      assert(isDeepStrictEqual(current, baselineAsset), `Unexpected change to production row ${baselineAsset.id}`);
    }

    if (current.status === 'approved') approvedCount += 1;
    else if (current.status === 'planned') plannedCount += 1;
    else throw new Error(`Unknown production status for ${current.id}: ${current.status}`);
  }

  assert(approvedCount + plannedCount === liveRows.length, 'Production manifest status totals are inconsistent');
  assert(manifest.summary.productionApproved === (importStatus === 'imported' ? 141 : 132), 'B13 recorded approved checkpoint is invalid');
  assert(manifest.summary.productionPlanned === (importStatus === 'imported' ? 9 : 18), 'B13 recorded planned checkpoint is invalid');
  assert(manifest.summary.newlyApproved === (importStatus === 'imported' ? 9 : 0), 'B13 recorded import count is invalid');
  assert(manifest.summary.previousApprovedUnchanged === 132, 'B13 must preserve all 132 previously approved rows');
  assert(manifest.summary.ownerApprovalRequired === false && manifest.summary.ownerApprovalStatus === 'approved', 'B13 owner approval checkpoint is invalid');
  assert(manifest.summary.independentReview === 'accepted' && manifest.summary.animationCandidates === 0, 'B13 Review or animation checkpoint is invalid');
  assert(importStatus === 'not-imported' ? approvedCount === 132 && plannedCount === 18 : approvedCount >= 141 && plannedCount <= 9,
    'Live production counts do not match the B13 lifecycle state');

  return {
    importStatus,
    productionManifest: { entries: liveRows.length, approved: approvedCount, planned: plannedCount },
    productionCandidates,
  };
}
