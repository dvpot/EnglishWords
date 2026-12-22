import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { approvedAssetPath, isCurrentImageRequest, pickEntry, toCard } from '../app/src/engine.js';
import { initializeTelegram } from '../app/src/platform.js';
import { CMUDICT_REVISION, CMUDICT_SHA256, rebuildCandidateIPA } from '../scripts/cmudict-ipa.mjs';
import { ipaNormalizationRules, normalizeIpa } from '../scripts/ipa-normalization.mjs';
import { inspectWebp, validateContent } from '../scripts/content-validation.mjs';
import {
  approveFixtureEntries,
  createStaticContentValidationRoot,
  decodedWebpFixtures,
  plannedContentFixture,
  writeFixtureAssets,
} from './helpers/content-fixtures.mjs';

const rootDir = createStaticContentValidationRoot();
test.after(() => rmSync(rootDir, { recursive: true, force: true }));
const liveCatalog = JSON.parse(readFileSync(new URL('../data/content/starter-v1.json', import.meta.url), 'utf8'));
const liveManifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));
const livePronunciationEvidence = JSON.parse(readFileSync(new URL('../data/content/pronunciation-evidence-v2.json', import.meta.url), 'utf8'));

function createIsolatedFixtureRoot(t, fixture, suffix) {
  const fixtureRoot = mkdtempSync(join(tmpdir(), `englishwords-catalog-${suffix}-`));
  t.after(() => rmSync(fixtureRoot, { recursive: true, force: true }));
  writeFixtureAssets(fixtureRoot, fixture.assetBytes);
  return fixtureRoot;
}

test('validates live starter content and derives status counts from its current state', async () => {
  const summary = await validateContent({ catalog: liveCatalog, manifest: liveManifest, rootDir, mode: 'draft' });
  assert.equal(summary.entryCount, liveCatalog.entries.length);
  assert.equal(summary.assetCount, liveManifest.assets.length);
  assert.equal(summary.draftEntryCount, liveCatalog.entries.filter((entry) => entry.editorialStatus === 'draft').length);
  assert.equal(summary.nullIpaCount, liveCatalog.entries.filter((entry) => entry.pronunciation.ipa === null).length);
  assert.equal(summary.plannedAssetCount, liveManifest.assets.filter((asset) => asset.status === 'planned').length);
  assert.equal(summary.approvedAssetCount, liveManifest.assets.filter((asset) => asset.status === 'approved').length);
});

test('binds each active IPA to the accepted CMUdict ARPAbet projection', async () => {
  const evidenceById = new Map(livePronunciationEvidence.entries.map((row) => [row.id, row]));
  const summary = await validateContent({
    catalog: liveCatalog,
    manifest: liveManifest,
    pronunciationEvidence: livePronunciationEvidence,
    rootDir,
    mode: 'draft',
  });

  assert.equal(livePronunciationEvidence.datasetId, 'cmudict-en-us-ipa-v1');
  assert.equal(summary.verifiedIpaCount, liveCatalog.entries.length);
  for (const entry of liveCatalog.entries) {
    const evidence = evidenceById.get(entry.id);
    assert.ok(evidence, `missing evidence row for ${entry.id}`);
    assert.equal(entry.pronunciation.verificationStatus, 'verified', entry.id);
    assert.equal(evidence.verificationStatus, 'verified', entry.id);
    assert.equal(evidence.phonemicIPA, entry.pronunciation.ipa, entry.id);
    assert.equal(rebuildCandidateIPA(evidence), entry.pronunciation.ipa, entry.id);
    assert.ok(evidence.selectedSource || evidence.sourceComponents, entry.id);
  }
});

test('rejects a catalog IPA that no longer matches accepted CMUdict evidence', async () => {
  const mismatchedEvidence = structuredClone(livePronunciationEvidence);
  const row = mismatchedEvidence.entries.find(({ id }) => id === 'ew-0001');
  row.phonemicIPA = '/incorrect/';
  await assert.rejects(
    validateContent({
      catalog: liveCatalog,
      manifest: liveManifest,
      pronunciationEvidence: mismatchedEvidence,
      rootDir,
      mode: 'draft',
    }),
    (error) => error.name === 'ContentValidationError'
      && error.errors.some((message) => message.includes('Active pronunciation evidence is not the exact accepted projection'))
  );
});

test('rejects a CMUdict source URL that no longer points to its pinned line', async () => {
  const mismatchedEvidence = structuredClone(livePronunciationEvidence);
  const row = mismatchedEvidence.entries.find(({ id }) => id === 'ew-0001');
  row.selectedSource.url = 'https://github.com/cmusphinx/cmudict/blob/main/cmudict.dict';
  await assert.rejects(
    validateContent({
      catalog: liveCatalog,
      manifest: liveManifest,
      pronunciationEvidence: mismatchedEvidence,
      rootDir,
      mode: 'draft',
    }),
    (error) => error.name === 'ContentValidationError'
      && error.errors.some((message) => message.includes('Active pronunciation evidence is not the exact accepted projection'))
  );
});

test('requires each reviewed card to carry the accepted editorial review record', async () => {
  const mismatchedCatalog = structuredClone(liveCatalog);
  mismatchedCatalog.entries[0].editorialReview.source = 'unattributed test edit';
  await assert.rejects(validateContent({
    catalog: mismatchedCatalog,
    manifest: liveManifest,
    pronunciationEvidence: livePronunciationEvidence,
    rootDir,
    mode: 'draft',
  }), (error) => error.name === 'ContentValidationError'
    && error.errors.some((message) => message.includes('editorial review evidence does not match the accepted card review at ew-0001')));
});

test('normalizes source notation using the documented broad en-US rules', () => {
  const examples = [
    ['/ˈfɑ.ðɚ/', '/ˈfɑðɚ/'],
    ['/ˈfæm(ə)li/', '/ˈfæməli/'],
    ['/ˈkɪt͡ʃ(ə)n/', '/ˈkɪt͡ʃən/'],
    ['/ˈɛm(p).ti/', '/ˈɛmpti/'],
    ['/ˈtiːr/', '/ˈtiɹ/'],
    ['/haʊ̯s/', '/haʊs/'],
    ['/ˈlæ̝mp/', '/ˈlæmp/'],
  ];
  for (const [source, normalized] of examples) assert.equal(normalizeIpa(source), normalized);
  assert.equal(normalizeIpa(null), null);
});

test('active pronunciation registry contains only accepted CMUdict evidence', () => {
  assert.equal(livePronunciationEvidence.redistributionStatus, 'approved');
  assert.equal(livePronunciationEvidence.source.commit, CMUDICT_REVISION);
  assert.equal(livePronunciationEvidence.source.dictionarySha256, CMUDICT_SHA256);
  assert.equal(livePronunciationEvidence.entries.length, liveCatalog.entries.length);
  assert.ok(livePronunciationEvidence.entries.every((entry) => entry.editorialApproval === 'accepted'));
  assert.ok(livePronunciationEvidence.entries.every((entry) => entry.status !== 'test-fixture'));
});

test('draft mode accepts incomplete editorial and artwork state; release rejects the remainder', async (t) => {
  const allDraft = plannedContentFixture();
  const allDraftRoot = createIsolatedFixtureRoot(t, allDraft, 'all-draft');
  const draftSummary = await validateContent({ ...allDraft, rootDir: allDraftRoot, mode: 'draft' });
  assert.equal(draftSummary.draftEntryCount, allDraft.catalog.entries.length);

  const mixed = plannedContentFixture();
  const [webp] = await decodedWebpFixtures(1);
  approveFixtureEntries(mixed, 1, [webp]);
  const fixtureRoot = mkdtempSync(join(tmpdir(), 'englishwords-mixed-state-'));
  t.after(() => rmSync(fixtureRoot, { recursive: true, force: true }));
  writeFixtureAssets(fixtureRoot, mixed.assetBytes);

  const mixedSummary = await validateContent({ ...mixed, rootDir: fixtureRoot, mode: 'draft' });
  assert.equal(mixedSummary.draftEntryCount, 2);
  assert.equal(mixedSummary.approvedAssetCount, 1);
  assert.equal(mixedSummary.plannedAssetCount, 2);
  const remainingId = mixed.catalog.entries[1].id;
  await assert.rejects(
    validateContent({ ...mixed, rootDir: fixtureRoot, mode: 'release' }),
    (error) => error.name === 'ContentValidationError'
      && error.errors.some((message) => message.includes(remainingId) && message.includes('draft'))
      && error.errors.some((message) => message.includes(remainingId) && message.includes('planned'))
  );
});

test('release remains blocked until pronunciation redistribution review is approved', async (t) => {
  const fixture = plannedContentFixture();
  fixture.pronunciationEvidence.redistributionStatus = 'review-required';
  const fixtureRoot = createIsolatedFixtureRoot(t, fixture, 'license-gate');
  await assert.rejects(
    validateContent({ ...fixture, rootDir: fixtureRoot, mode: 'release' }),
    (error) => error.name === 'ContentValidationError'
      && error.errors.some((message) => message.includes('redistribution and license compatibility review is not approved'))
  );
});

test('release rejects altered active CMUdict evidence before evaluating artwork', async (t) => {
  const fixture = plannedContentFixture();
  fixture.pronunciationEvidence.entries[0].phonemicIPA = '/incorrect/';
  const fixtureRoot = createIsolatedFixtureRoot(t, fixture, 'bad-evidence');
  await assert.rejects(
    validateContent({ ...fixture, rootDir: fixtureRoot, mode: 'release' }),
    (error) => error.name === 'ContentValidationError'
      && error.errors.some((message) => message.includes('Active pronunciation evidence is not the exact accepted projection'))
  );
});

test('release accepts CMUdict evidence for reviewed fixture entries with real single-frame WebP assets', async (t) => {
  const fixture = plannedContentFixture();
  assert.equal(fixture.pronunciationEvidence.datasetId, 'cmudict-en-us-ipa-v1');
  const webps = await decodedWebpFixtures(fixture.catalog.entries.length);
  approveFixtureEntries(fixture, fixture.catalog.entries.length, webps);
  const fixtureRoot = mkdtempSync(join(tmpdir(), 'englishwords-reviewed-state-'));
  t.after(() => rmSync(fixtureRoot, { recursive: true, force: true }));
  writeFixtureAssets(fixtureRoot, fixture.assetBytes);

  const summary = await validateContent({ ...fixture, rootDir: fixtureRoot, mode: 'release' });
  assert.equal(summary.entryCount, 3);
  assert.equal(summary.draftEntryCount, 0);
  assert.equal(summary.nullIpaCount, 0);
  assert.equal(summary.approvedAssetCount, 3);
  assert.equal(summary.plannedAssetCount, 0);
});

test('rejects catalog schema errors and broken catalog-to-manifest references', async (t) => {
  const fixture = plannedContentFixture();
  const fixtureRoot = createIsolatedFixtureRoot(t, fixture, 'invalid-content');
  const invalidCatalog = structuredClone(fixture.catalog);
  invalidCatalog.entries[0].meaning.ru = '';
  await assert.rejects(validateContent({ ...fixture, catalog: invalidCatalog, rootDir: fixtureRoot, mode: 'draft' }));

  const invalidManifest = structuredClone(fixture.manifest);
  invalidManifest.assets[0].path = '../images/apple.jpg';
  await assert.rejects(validateContent({ ...fixture, manifest: invalidManifest, rootDir: fixtureRoot, mode: 'draft' }));
});

test('rejects truncated and animated WebP containers before accepting asset metadata', async () => {
  const fakeWebp = Buffer.alloc(26);
  fakeWebp.write('RIFF', 0);
  fakeWebp.writeUInt32LE(fakeWebp.length - 8, 4);
  fakeWebp.write('WEBP', 8);
  fakeWebp.write('VP8L', 12);
  fakeWebp.writeUInt32LE(5, 16);
  fakeWebp[20] = 0x2f;
  fakeWebp[21] = 0xff;
  fakeWebp[22] = 0xc1;
  fakeWebp[23] = 0x7f;
  assert.deepEqual(inspectWebp(fakeWebp), { width: 512, height: 512 });

  const [validWebp] = await decodedWebpFixtures(1);
  assert.deepEqual(inspectWebp(validWebp), { width: 512, height: 512 });
  const vp8xPayload = Buffer.alloc(10);
  vp8xPayload[0] = 0x02;
  const vp8xChunk = Buffer.alloc(18);
  vp8xChunk.write('VP8X', 0);
  vp8xChunk.writeUInt32LE(vp8xPayload.length, 4);
  vp8xPayload.copy(vp8xChunk, 8);
  const body = Buffer.concat([vp8xChunk, validWebp.subarray(12)]);
  const animatedWebp = Buffer.alloc(12 + body.length);
  animatedWebp.write('RIFF', 0);
  animatedWebp.writeUInt32LE(animatedWebp.length - 8, 4);
  animatedWebp.write('WEBP', 8);
  body.copy(animatedWebp, 12);
  assert.throws(() => inspectWebp(animatedWebp), /animated WebP/);

  const duplicateImage = Buffer.concat([validWebp, validWebp.subarray(12)]);
  duplicateImage.writeUInt32LE(duplicateImage.length - 8, 4);
  assert.throws(() => inspectWebp(duplicateImage), /exactly one static image frame/);
});

test('Chromium pixel decoding rejects the historical 26-byte fake WebP fixture', async (t) => {
  const fixture = plannedContentFixture();
  const fakeWebp = Buffer.alloc(26);
  fakeWebp.write('RIFF', 0);
  fakeWebp.writeUInt32LE(fakeWebp.length - 8, 4);
  fakeWebp.write('WEBP', 8);
  fakeWebp.write('VP8L', 12);
  fakeWebp.writeUInt32LE(5, 16);
  fakeWebp[20] = 0x2f;
  fakeWebp[21] = 0xff;
  fakeWebp[22] = 0xc1;
  fakeWebp[23] = 0x7f;
  approveFixtureEntries(fixture, 1, [fakeWebp]);
  fixture.manifest.assets[0].sha256 = createHash('sha256').update(fakeWebp).digest('hex');
  fixture.assetBytes.set(fixture.manifest.assets[0].path, fakeWebp);
  const fixtureRoot = mkdtempSync(join(tmpdir(), 'englishwords-corrupt-webp-'));
  t.after(() => rmSync(fixtureRoot, { recursive: true, force: true }));
  writeFixtureAssets(fixtureRoot, fixture.assetBytes);

  await assert.rejects(
    validateContent({ ...fixture, rootDir: fixtureRoot, mode: 'draft' }),
    (error) => error.name === 'ContentValidationError'
      && error.errors.some((message) => message.includes(fixture.catalog.entries[0].id) && message.includes('Chromium WebP pixel decoding'))
  );
});

test('maps catalog fields to the card without assuming production IPA state', () => {
  const fixture = plannedContentFixture();
  const entry = structuredClone(fixture.catalog.entries[0]);
  entry.pronunciation.ipa = null;
  assert.deepEqual(toCard(entry), {
    id: entry.id,
    lemma: entry.lemma,
    meaning: entry.meaning.ru,
    ipa: null,
    exampleEn: entry.example.en,
    exampleRu: entry.example.ru,
    assetId: entry.visual.assetId,
  });
  assert.equal(toCard(liveCatalog.entries.find(({ id }) => id === 'ew-0005')).ipa, '/ˈfæməli/');
  assert.equal(toCard(liveCatalog.entries.find(({ id }) => id === 'ew-0146')).ipa, '/ɪn ˈfɹʌnt əv/');
});

test('only exposes an approved illustration path and ignores stale image callbacks', () => {
  const fixture = plannedContentFixture();
  assert.equal(approvedAssetPath(fixture.catalog.entries[0], fixture.manifest), null);
  const approved = structuredClone(fixture.manifest);
  approved.assets[0].status = 'approved';
  assert.equal(approvedAssetPath(fixture.catalog.entries[0], approved), `assets/vocabulary/${fixture.catalog.entries[0].id}.webp`);
  assert.equal(isCurrentImageRequest(4, 5, 'ew-9001', 'ew-9002'), false);
  assert.equal(isCurrentImageRequest(5, 5, 'ew-9002', 'ew-9002'), true);
});

test('random card choice avoids an immediate repeat using stable IDs', () => {
  assert.equal(pickEntry([], 'ew-9001'), null);
  assert.equal(pickEntry([{ id: 'ew-9001' }], 'ew-9001').id, 'ew-9001');
  assert.equal(pickEntry([{ id: 'ew-9001' }, { id: 'ew-9002' }], 'ew-9001', () => 0).id, 'ew-9002');
});

test('initializes Telegram when available and falls back cleanly in a browser', () => {
  let readyCalls = 0;
  const username = initializeTelegram({
    ready() { readyCalls += 1; },
    initDataUnsafe: { user: { first_name: 'Alex' } },
  });
  assert.equal(username, 'Alex');
  assert.equal(readyCalls, 1);
  assert.equal(initializeTelegram(undefined), null);
});
