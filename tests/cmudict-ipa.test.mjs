import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import {
  CMUDICT_REVISION,
  CMUDICT_SHA256,
  CMUDICT_LICENSE_SHA256,
  buildCMUDictCandidate,
  candidateWords,
  convertARPAbet,
  parseCMUDict,
  rebuildCandidateIPA,
} from '../scripts/cmudict-ipa.mjs';
import { assertEvidenceMatchesCandidate } from '../scripts/cmudict-evidence.mjs';
import { validateContent } from '../scripts/content-validation.mjs';
import { plannedContentFixture } from './helpers/content-fixtures.mjs';
import { prepareProjectSandbox, writeSandboxContent } from './helpers/project-sandbox.mjs';

const candidate = JSON.parse(readFileSync(new URL('../data/content/cmudict-ipa-candidate-v1.json', import.meta.url), 'utf8'));
const catalog = JSON.parse(readFileSync(new URL('../data/content/starter-v1.json', import.meta.url), 'utf8'));
const candidateSchema = JSON.parse(readFileSync(new URL('../data/content/cmudict-ipa-candidate-v1.schema.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));
const evidence = JSON.parse(readFileSync(new URL('../data/content/pronunciation-evidence-v2.json', import.meta.url), 'utf8'));
const acceptance = JSON.parse(readFileSync(new URL('../data/content/cmudict-ipa-acceptance-v1.json', import.meta.url), 'utf8'));
const evidenceSchema = JSON.parse(readFileSync(new URL('../data/content/pronunciation-evidence-v2.schema.json', import.meta.url), 'utf8'));
const evidenceBytes = readFileSync(new URL('../data/content/cmudict-ipa-candidate-v1.json', import.meta.url));
const projectRoot = fileURLToPath(new URL('../', import.meta.url));

test('maps ARPAbet phones, vowel reduction, rhotics, affricates, and syllable stress', () => {
  assert.equal(convertARPAbet('M AH1 DH ER0'), '/ˈmʌðɚ/');
  assert.equal(convertARPAbet('B AH0 N AE1 N AH0'), '/bəˈnænə/');
  assert.equal(convertARPAbet('T UW1'), '/tu/');
  assert.equal(convertARPAbet('T AH0'), '/tə/');
  assert.equal(convertARPAbet('F R AH1 N T', { retainMonosyllableStress: true }), '/ˈfɹʌnt/');
  assert.equal(convertARPAbet('B AE1 TH R UW2 M', { stressOnsetIndexOverrides: { 4: 3 } }), '/ˈbæθˌɹum/');
  assert.equal(convertARPAbet('HH AA1 S P IH2 T AH0 L', { stressOnsetIndexOverrides: { 4: 3 } }), '/ˈhɑsˌpɪtəl/');
  assert.equal(convertARPAbet('CH EH1 R'), '/t͡ʃɛɹ/');
  assert.equal(convertARPAbet('JH AH1 M P'), '/d͡ʒʌmp/');
  assert.throws(() => convertARPAbet('B XX1 D'), /Unexpected stress marker in CMUdict phoneme/);
});

test('parses exact CMUdict lines, alternate keys, inline comments, and source line numbers', () => {
  const source = [
    ';;; fixture',
    'read R EH1 D',
    'read(2) R IY1 D',
    'to T UW1 # strong form',
    'to(2) T IH0',
    'to(3) T AH0',
  ].join('\n');
  const dictionary = parseCMUDict(source);
  assert.deepEqual(dictionary.get('read').map((entry) => [entry.key, entry.arpabet, entry.line]), [
    ['read', 'R EH1 D', 2],
    ['read(2)', 'R IY1 D', 3],
  ]);
  assert.deepEqual(dictionary.get('to').map((entry) => [entry.key, entry.arpabet, entry.line]), [
    ['to', 'T UW1', 4],
    ['to(2)', 'T IH0', 5],
    ['to(3)', 'T AH0', 6],
  ]);
});

test('builds the independent 150-entry candidate without reading historical IPA', () => {
  assert.deepEqual(candidateWords({ entries: [{ id: 'ew-0001', lemma: 'mother', partOfSpeech: 'noun', pronunciation: { ipa: 'do not read' } }] }), [
    { id: 'ew-0001', lemma: 'mother', partOfSpeech: 'noun' },
  ]);
  assert.equal(candidate.source.commit, CMUDICT_REVISION);
  assert.equal(candidate.source.dictionarySha256, CMUDICT_SHA256);
  assert.equal(candidate.source.licenseSha256, CMUDICT_LICENSE_SHA256);
  assert.equal(candidate.entries.length, 150);
  assert.equal(new Set(candidate.entries.map((entry) => entry.id)).size, 150);
  assert.deepEqual(candidate.entries.map(({ id, lemma, partOfSpeech }) => ({ id, lemma, partOfSpeech })),
    catalog.entries.map(({ id, lemma, partOfSpeech }) => ({ id, lemma, partOfSpeech })));

  const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: false });
  const validate = ajv.compile(candidateSchema);
  assert.equal(validate(candidate), true, JSON.stringify(validate.errors));

  for (const entry of candidate.entries) {
    assert.equal(rebuildCandidateIPA(entry), entry.phonemicIPA, entry.id);
    const sourceLines = entry.selectedSource ? [entry.selectedSource] : entry.sourceComponents.map(({ source }) => source);
    for (const source of sourceLines) {
      assert.ok(source.url.startsWith(`https://github.com/cmusphinx/cmudict/blob/${CMUDICT_REVISION}/cmudict.dict#L`), entry.id);
      assert.ok(source.url.endsWith(`#L${source.line}`), `${entry.id} must link to its exact source line`);
    }
    const alternateLines = entry.alternatives ?? entry.sourceComponents?.flatMap(({ alternatives }) => alternatives) ?? [];
    for (const source of alternateLines) {
      assert.ok(source.url.startsWith(`https://github.com/cmusphinx/cmudict/blob/${CMUDICT_REVISION}/cmudict.dict#L`), entry.id);
      assert.ok(source.url.endsWith(`#L${source.line}`), `${entry.id} alternative must link to its exact source line`);
    }
  }
  assert.equal(candidate.entries.filter((entry) => entry.status === 'direct-cmudict-entry').length, 148);
  assert.equal(candidate.entries.filter((entry) => entry.status === 'editorial-phrase-composition').length, 2);
  assert.equal(candidate.entries.find((entry) => entry.id === 'ew-0084').selectedSource.key, 'read(2)');
  assert.equal(candidate.entries.find((entry) => entry.id === 'ew-0094').selectedSource.key, 'close(2)');
  assert.equal(candidate.entries.find((entry) => entry.id === 'ew-0146').phonemicIPA, '/ɪn ˈfɹʌnt əv/');
  assert.equal(candidate.entries.find((entry) => entry.id === 'ew-0148').phonemicIPA, '/ˈnɛkst tə/');
});

test('active evidence is the exact accepted projection of all 150 candidate rows', () => {
  const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: false });
  const validate = ajv.compile(evidenceSchema);
  assert.equal(validate(evidence), true, JSON.stringify(validate.errors));
  assert.equal(acceptance.decision.status, 'accepted-for-integration');
  assert.equal(acceptance.redistribution.status, 'approved');
  assert.equal(evidence.datasetId, candidate.candidateId);
  assert.equal(evidence.entries.length, 150);
  assert.equal(evidence.entries.filter((entry) => entry.status === 'direct-cmudict-entry').length, 148);
  assert.equal(evidence.entries.filter((entry) => entry.status === 'editorial-phrase-composition').length, 2);
  assert.ok(evidence.entries.every((entry) => entry.verificationStatus === 'verified' && entry.editorialApproval === 'accepted'));
  assertEvidenceMatchesCandidate(evidence, candidate, acceptance, evidenceBytes);
});

test('rejects a different CMUdict source hash and preserves the original license verbatim', () => {
  assert.throws(() => buildCMUDictCandidate([], new Map(), 'wrong source'), /SHA-256 mismatch/);
  const dataLicense = readFileSync(new URL('../data/content/CMUDICT-LICENSE.txt', import.meta.url));
  const publicLicense = readFileSync(new URL('../app/public/licenses/CMUDICT-LICENSE.txt', import.meta.url));
  assert.deepEqual(publicLicense, dataLicense);
  assert.equal(createHash('sha256').update(dataLicense).digest('hex'), CMUDICT_LICENSE_SHA256);
  assert.match(dataLicense.toString('utf8'), /Copyright \(C\) 1993-2015 Carnegie Mellon University/);
  assert.match(dataLicense.toString('utf8'), /AS IS/);
});

test('content validation rejects a modified public CMUdict license notice', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'englishwords-cmudict-license-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const fixture = plannedContentFixture();
  prepareProjectSandbox(root);
  writeSandboxContent(root, fixture);
  const licensePath = join(root, 'app/public/licenses/CMUDICT-LICENSE.txt');
  writeFileSync(licensePath, 'altered license text');
  await assert.rejects(validateContent({
    ...fixture,
    rootDir: root,
    mode: 'draft',
  }), (error) => error.name === 'ContentValidationError'
    && error.errors.includes('public CMUdict license notice does not match the pinned source license'));
});

test('generates the 150-context comparison report deterministically', (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'englishwords-cmudict-report-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const outputPath = join(temp, 'comparison.md');
  const reportScript = join(projectRoot, 'scripts/report-cmudict-comparison.mjs');
  const candidatePath = join(projectRoot, 'data/content/cmudict-ipa-candidate-v1.json');
  const run = () => spawnSync(process.execPath, [reportScript, candidatePath, outputPath], {
    cwd: projectRoot,
    encoding: 'utf8',
  });
  const first = run();
  assert.equal(first.status, 0, `${first.stdout}\n${first.stderr}`);
  const firstOutput = readFileSync(outputPath, 'utf8');
  const second = run();
  assert.equal(second.status, 0, `${second.stdout}\n${second.stderr}`);
  const secondOutput = readFileSync(outputPath, 'utf8');
  assert.equal(secondOutput, firstOutput);
  assert.equal(firstOutput.split('\n').filter((line) => /^\| ew-[0-9]{4} \|/u.test(line)).length, 150);
  assert.match(firstOutput, /read a book/i);
  assert.match(firstOutput, /117 совпали, 32 различаются, 1 историческая строка/);
});
