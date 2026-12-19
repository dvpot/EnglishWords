import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(fileURLToPath(new URL('../../../../../', import.meta.url)));
const batchDir = resolve(rootDir, 'assets/batches/B12/v1');
const candidateHead = '1920462ac71bcd20db1a82b2778716c11830b3bc';
const parentHead = '73203d5dee886610510d908ddd1e2aa65380542e';
const actualHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: rootDir, encoding: 'utf8' }).trim();
if (actualHead !== candidateHead) throw new Error(`Review evidence is for ${candidateHead}, current HEAD is ${actualHead}`);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const manifestPath = resolve(batchDir, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const ci = JSON.parse(readFileSync(resolve(batchDir, 'qa/ci-results.json'), 'utf8'));
const productionManifestPath = 'data/content/assets-v1.json';
const productionManifestBytes = readFileSync(resolve(rootDir, productionManifestPath));
const parentManifestBytes = execFileSync('git', ['show', `${parentHead}:${productionManifestPath}`], { cwd: rootDir });
if (!productionManifestBytes.equals(parentManifestBytes)) throw new Error('Production asset manifest differs from the pre-B12 candidate baseline');
const productionManifestSha256 = hash(productionManifestBytes);
if (productionManifestSha256 !== '886276b5ebff32236fc3dc5f68aa08b494a918e48d274e7a2270c4c9d53a3eba') throw new Error('Production asset manifest baseline SHA does not match the reviewed value');
if (ci.candidateHead !== candidateHead || ci.push.status !== 'success' || ci.pullRequest.status !== 'success') throw new Error('Candidate HEAD must have successful Push and PR CI before Review is recorded');

const candidates = manifest.candidates.map((candidate) => {
  for (const [key, descriptor] of Object.entries({ source: candidate.assets.source, master: candidate.assets.master, reviewWebp: candidate.assets.reviewWebp })) {
    const bytes = readFileSync(resolve(rootDir, descriptor.path));
    if (bytes.length !== descriptor.bytes || hash(bytes) !== descriptor.sha256) throw new Error(`${candidate.id}: ${key} SHA/size changed after review`);
  }
  return { id: candidate.id, webpSha256: candidate.assets.reviewWebp.sha256, decision: 'ACCEPT' };
});
if (candidates.length !== 9 || candidates.some(({ decision }) => decision !== 'ACCEPT')) throw new Error('Independent Review must accept exactly nine static candidates');

manifest.status = 'candidate-owner-approval-pending';
manifest.candidateHead = candidateHead;
manifest.baseline = {
  commit: parentHead,
  productionManifestPath,
  productionManifestSha256,
  productionApproved: 123,
  productionPlanned: 27,
  unchanged: true,
};
manifest.independentReview = {
  status: 'accepted',
  reviewer: 'Независимый ChatGPT static Review',
  reviewedHead: candidateHead,
  reviewDocument: 'codex/reviews/002b-b12-static-review.md',
  reviewedAt: new Date().toISOString(),
  candidates,
  reviewPackage: 'docs/content/B12_REVIEW.md',
};
manifest.staticOwnerDecision = {
  status: 'pending-sha-bound-decision',
  decisionDocument: 'docs/content/B12_OWNER_DECISION.md',
};
manifest.summary = {
  candidateCount: 9,
  independentReview: 'accepted-9-of-9',
  productionApproved: 123,
  productionPlanned: 27,
  ownerApprovalRequired: true,
  ownerApprovalStatus: 'pending-sha-bound-decision',
  importStatus: 'not-imported',
  animationCandidates: 0,
};
manifest.qa.ci = ci;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ candidateHead, productionManifestSha256, independentReview: 'ACCEPT 9/9', ownerDecision: 'pending', importStatus: 'not-imported' }, null, 2));
