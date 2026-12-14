import { createHash } from 'node:crypto';
import {
  CMUDICT_LICENSE_SHA256,
  CMUDICT_REVISION,
  CMUDICT_SHA256,
  CMUDICT_SOURCE_URL,
  rebuildCandidateIPA,
} from './cmudict-ipa.mjs';

export const CMUDICT_EVIDENCE_SCHEMA_VERSION = 2;

export function buildAcceptedPronunciationEvidence(candidate, acceptance, candidateBytes) {
  const candidateSha256 = createHash('sha256').update(candidateBytes).digest('hex');
  if (candidateSha256 !== acceptance.candidateSha256) {
    throw new Error(`Accepted CMUdict candidate SHA-256 mismatch: expected ${acceptance.candidateSha256}, got ${candidateSha256}`);
  }
  if (candidate.candidateId !== acceptance.candidateId
    || candidate.source.commit !== acceptance.sourceCommit
    || candidate.source.commit !== CMUDICT_REVISION
    || candidate.source.dictionarySha256 !== acceptance.sourceDictionarySha256
    || candidate.source.dictionarySha256 !== CMUDICT_SHA256
    || candidate.source.dictionaryUrl !== CMUDICT_SOURCE_URL
    || candidate.source.licenseSha256 !== CMUDICT_LICENSE_SHA256) {
    throw new Error('Accepted CMUdict decision does not match the candidate source identity');
  }
  if (acceptance.decision.status !== 'accepted-for-integration'
    || acceptance.redistribution.status !== 'approved') {
    throw new Error('CMUdict candidate does not have an integration and redistribution acceptance');
  }

  const directCount = candidate.entries.filter((entry) => entry.status === 'direct-cmudict-entry').length;
  const phraseCount = candidate.entries.length - directCount;
  if (directCount !== acceptance.decision.directEntries
    || phraseCount !== acceptance.decision.editorialPhraseCompositions) {
    throw new Error('Accepted CMUdict decision counts do not match the candidate');
  }

  const entries = candidate.entries.map((entry) => {
    if (rebuildCandidateIPA(entry) !== entry.phonemicIPA) {
      throw new Error(`CMUdict IPA cannot be reproduced from recorded ARPAbet at ${entry.id}`);
    }
    const { editorialApproval: ignoredApproval, ...sourceRecord } = entry;
    void ignoredApproval;
    const hasVariants = entry.alternatives?.length > 0
      || entry.sourceComponents?.some((component) => component.alternatives.length > 0);
    return {
      ...sourceRecord,
      verificationStatus: 'verified',
      reviewConfidence: entry.status === 'editorial-phrase-composition' || hasVariants ? 'medium' : 'high',
      editorialApproval: 'accepted',
    };
  });

  return {
    schemaVersion: CMUDICT_EVIDENCE_SCHEMA_VERSION,
    datasetId: candidate.candidateId,
    redistributionStatus: acceptance.redistribution.status,
    source: candidate.source,
    conversion: candidate.transcription,
    acceptance: {
      status: acceptance.decision.status,
      reviewer: acceptance.decision.reviewer,
      decidedAt: acceptance.decision.decidedAt,
      referenceUrl: acceptance.decision.referenceUrl,
      candidateSha256,
      sourceDictionarySha256: candidate.source.dictionarySha256,
    },
    editorialReview: acceptance.editorialReview,
    entries,
  };
}

export function assertEvidenceMatchesCandidate(evidence, candidate, acceptance, candidateBytes) {
  const expected = buildAcceptedPronunciationEvidence(candidate, acceptance, candidateBytes);
  const expectedById = new Map(expected.entries.map((entry) => [entry.id, entry]));
  const expectedEntries = evidence.entries.map(({ id }) => expectedById.get(id));
  if (expectedEntries.some((entry) => !entry)
    || JSON.stringify({ ...expected, entries: expectedEntries }) !== JSON.stringify(evidence)) {
    throw new Error('Active pronunciation evidence is not the exact accepted projection of the pinned CMUdict candidate');
  }
  return expected;
}
