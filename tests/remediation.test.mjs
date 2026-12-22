import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync } from 'node:fs';
import { validateContent } from '../scripts/content-validation.mjs';
import { createStaticContentValidationRoot } from './helpers/content-fixtures.mjs';

const rootDir = createStaticContentValidationRoot();
test.after(() => rmSync(rootDir, { recursive: true, force: true }));
const catalog = JSON.parse(readFileSync(new URL('../data/content/starter-v1.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));
const activeEvidence = JSON.parse(readFileSync(new URL('../data/content/pronunciation-evidence-v2.json', import.meta.url), 'utf8'));

function validationEvidenceFor(catalogFixture) {
  const evidence = structuredClone(activeEvidence);
  evidence.datasetId = 'content-validation-fixture';
  const catalogById = new Map(catalogFixture.entries.map((entry) => [entry.id, entry]));
  for (const row of evidence.entries) {
    const entry = catalogById.get(row.id);
    row.lemma = entry.lemma;
    row.partOfSpeech = entry.partOfSpeech;
  }
  return evidence;
}

test('general validation permits reordered IDs and equal glosses for different lemmas', async () => {
  const reordered = structuredClone(catalog);
  reordered.entries.reverse();
  const first = reordered.entries[0];
  const second = reordered.entries.find((entry) => entry.partOfSpeech === first.partOfSpeech && entry.id !== first.id);
  second.lemma = 'review-fixture-lemma';
  second.meaning.ru = first.meaning.ru;

  const result = await validateContent({
    catalog: reordered,
    manifest,
    pronunciationEvidence: validationEvidenceFor(reordered),
    rootDir,
    mode: 'draft',
  });
  assert.equal(result.entryCount, catalog.entries.length);
});

test('general validation rejects a duplicate stable ID and an exact duplicate sense tuple', async () => {
  const duplicateId = structuredClone(catalog);
  duplicateId.entries[1].id = duplicateId.entries[0].id;
  await assert.rejects(validateContent({ catalog: duplicateId, manifest, rootDir, mode: 'draft' }));

  const duplicateSense = structuredClone(catalog);
  duplicateSense.entries[1].lemma = duplicateSense.entries[0].lemma;
  duplicateSense.entries[1].partOfSpeech = duplicateSense.entries[0].partOfSpeech;
  duplicateSense.entries[1].meaning.ru = duplicateSense.entries[0].meaning.ru;
  await assert.rejects(
    validateContent({ catalog: duplicateSense, manifest, rootDir, mode: 'draft' }),
    (error) => error.errors.some((message) => message.includes('duplicate lemma, part of speech, and Russian meaning'))
  );
});
