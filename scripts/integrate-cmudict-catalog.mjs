import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CMUDICT_LICENSE_SHA256 } from './cmudict-ipa.mjs';
import { buildAcceptedPronunciationEvidence } from './cmudict-evidence.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const candidatePath = resolve(root, 'data/content/cmudict-ipa-candidate-v1.json');
const acceptancePath = resolve(root, 'data/content/cmudict-ipa-acceptance-v1.json');
const catalogPath = resolve(root, 'data/content/starter-v1.json');
const evidencePath = resolve(root, 'data/content/pronunciation-evidence-v2.json');
const candidateBytes = readFileSync(candidatePath);
const candidate = JSON.parse(candidateBytes.toString('utf8'));
const acceptance = JSON.parse(readFileSync(acceptancePath, 'utf8'));
const licenseBytes = readFileSync(resolve(root, 'data/content/CMUDICT-LICENSE.txt'));
const publicLicenseBytes = readFileSync(resolve(root, 'app/public/licenses/CMUDICT-LICENSE.txt'));
if (createHash('sha256').update(licenseBytes).digest('hex') !== CMUDICT_LICENSE_SHA256
  || !licenseBytes.equals(publicLicenseBytes)) {
  throw new Error('CMUdict LICENSE copies must match the pinned original notice');
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
const candidateById = new Map(candidate.entries.map((entry) => [entry.id, entry]));
const originalIdentity = catalog.entries.map(({ id, lemma, partOfSpeech, category }) => ({ id, lemma, partOfSpeech, category }));
if (catalog.entries.length !== candidate.entries.length || candidateById.size !== candidate.entries.length) {
  throw new Error('Catalog and accepted CMUdict candidate must contain the same unique entries');
}

for (const entry of catalog.entries) {
  const accepted = candidateById.get(entry.id);
  if (!accepted || entry.lemma !== accepted.lemma || entry.partOfSpeech !== accepted.partOfSpeech) {
    throw new Error(`CMUdict candidate identity does not match catalog entry ${entry.id}`);
  }
  const evidenceConfidence = accepted.status === 'editorial-phrase-composition'
    || accepted.alternatives?.length
    || accepted.sourceComponents?.some((component) => component.alternatives.length)
    ? 'medium'
    : 'high';
  entry.pronunciation = {
    locale: 'en-US',
    ipa: accepted.phonemicIPA,
    verificationStatus: 'verified',
    reviewConfidence: evidenceConfidence,
  };
  entry.editorialStatus = 'reviewed';
  entry.editorialReview = structuredClone(acceptance.editorialReview);
}

if (JSON.stringify(originalIdentity) !== JSON.stringify(catalog.entries.map(({ id, lemma, partOfSpeech, category }) => ({ id, lemma, partOfSpeech, category })))) {
  throw new Error('Integration changed a stable ID, lemma, part of speech, or category');
}

const evidence = buildAcceptedPronunciationEvidence(candidate, acceptance, candidateBytes);
writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
writeFileSync(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
console.log(`Integrated ${catalog.entries.length} accepted CMUdict IPA records and editorially reviewed text; artwork status was not changed.`);
